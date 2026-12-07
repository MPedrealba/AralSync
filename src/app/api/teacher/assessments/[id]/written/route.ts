import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, authErrorResponse, AuthError } from '@/lib/auth';
import { ok, fail } from '@/lib/api';
import connectDB from '../../../../../../../database/db';
import Assessment from '../../../../../../../models/Assessment';
import { logAudit } from '@/lib/audit';
import { syncLearnerPhilIriMetrics } from '@/lib/philIriSync';
import { isValidObjectId } from '@/lib/safeFileUpload';

/** OMR mastery bands (mirror of the scanner). */
const masteryFromPercentage = (pct: number): string => {
  if (pct >= 90) return 'Proficient';
  if (pct >= 75) return 'Approaching';
  if (pct >= 50) return 'Developing';
  return 'Beginning';
};

/**
 * PATCH /api/teacher/assessments/[id]/written
 * Teacher manually grades the written items of an OMR assessment that was
 * scanned as "partial" (has written items that the machine cannot grade).
 *
 * Body: { scores: number[] }  — one value per written item, parallel to
 * assessment.writtenItems. Each must be within [0, item.max].
 *
 * Recomputes the final percentage: (mcCorrect + writtenScoreAwarded) / totalItems,
 * marks gradingStatus 'complete', and refreshes masteryLevel.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const teacher = await requireAuth(req, ['teacher']);
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return fail('Invalid assessment ID', 400);
    }
    const body = await req.json();
    const { scores } = body || {};

    if (!Array.isArray(scores)) {
      return fail('scores[] is required.', 400);
    }

    await connectDB();

    const assessment = await Assessment.findById(id);
    if (!assessment) return fail('Assessment not found', 404);

    const writtenItems = assessment.writtenItems ?? [];
    if (scores.length !== writtenItems.length) {
      return fail(
        `Expected ${writtenItems.length} scores but received ${scores.length}.`,
        400
      );
    }

    // Clamp every score to [0, item.max]
    let writtenScore = 0;
    let calculatedWrittenMax = 0;
    const itemDetails = Array.isArray(body?.itemDetails) ? body.itemDetails : [];
    const writtenItemResults = scores.map((raw: any, i: number) => {
      const meta = writtenItems[i];
      const max = meta?.max ?? 1;
      calculatedWrittenMax += max;
      const val = Math.max(0, Math.min(max, Number(raw) || 0));
      writtenScore += val;
      const detail = itemDetails[i] || {};
      return {
        index: meta?.index ?? i,
        prompt: meta?.prompt || `Item ${(meta?.index ?? i) + 1}`,
        score: val,
        max,
        matchType: detail.matchType || undefined,
        conceptBadge: detail.conceptBadge || undefined,
        teacherRemediationNote: detail.teacherRemediationNote || undefined,
      };
    });

    const writtenMax = assessment.writtenMax || calculatedWrittenMax;
    const mcAvailable = assessment.mcTotal ?? Math.max(0, (assessment.totalItems || 0) - writtenItems.length);
    const maxPossiblePoints = (mcAvailable + writtenMax) || assessment.totalItems || 50;
    const totalItems = assessment.totalItems || (mcAvailable + writtenItems.length) || 50;
    const mcCorrect = assessment.scoredItems ?? 0;
    const scoredPoints = mcCorrect + writtenScore;
    const pct = Math.min(100, Math.max(0, Math.round((scoredPoints / maxPossiblePoints) * 100)));

    const updated = await Assessment.findByIdAndUpdate(
      id,
      {
        writtenScore,
        writtenItemResults,
        gradingStatus: 'complete',
        status: 'approved',
        score: pct,
        masteryLevel: masteryFromPercentage(pct),
      },
      { new: true }
    );

    let philIri = null;
    if (assessment.subject === 'Reading' || assessment.type === 'READING_FLUENCY' || assessment.type === 'COMPREHENSION') {
      philIri = await syncLearnerPhilIriMetrics(assessment.studentId);
    }

    await logAudit({
      actorId: teacher.id,
      actorName: teacher.name,
      role: 'teacher',
      action: 'assessment_written_graded',
      targetType: 'Assessment',
      targetId: id,
      meta: {
        writtenScore,
        totalItems,
        score: pct,
        masteryLevel: updated?.masteryLevel,
        studentId: String(assessment.studentId || ''),
      },
    });

    return ok({
      id,
      score: pct,
      writtenScore,
      writtenMax: assessment.writtenMax,
      gradingStatus: 'complete',
      masteryLevel: updated?.masteryLevel,
    });
  } catch (error) {
    if (error instanceof AuthError) return authErrorResponse(error);
    console.error('Written Grading Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}