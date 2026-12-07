import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, authErrorResponse, AuthError } from '@/lib/auth';
import { ok, fail } from '@/lib/api';
import connectDB from '../../../../../../../database/db';
import Intervention from '../../../../../../../models/Intervention';
import { logAudit } from '@/lib/audit';
import { isValidObjectId } from '@/lib/safeFileUpload';

/**
 * PATCH /api/teacher/interventions/[id]/grade
 * Allows teachers, coordinators, or principals to review, score, add feedback,
 * and approve/complete a student activity submission.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const teacher = await requireAuth(req, ['teacher', 'coordinator', 'principal']);
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return fail('Invalid intervention ID', 400);
    }

    const body = await req.json();
    const { gradeScore, teacherRemarks, status } = body || {};

    await connectDB();

    const intervention = await Intervention.findById(id).populate('studentId', 'name');
    if (!intervention) {
      return fail('Intervention not found', 404);
    }

    // Enforce mandatory grade score validation rule
    const isScoreEmpty =
      gradeScore === undefined ||
      gradeScore === null ||
      (typeof gradeScore === 'string' && gradeScore.trim() === '');

    if (!isScoreEmpty) {
      let rawScore = gradeScore;
      if (typeof rawScore === 'string' && rawScore.includes('/')) {
        rawScore = rawScore.split('/')[0].trim();
      }
      const numericScore = Number(rawScore);
      const maxAllowed = intervention.maxPoints != null ? intervention.maxPoints : 100;
      if (isNaN(numericScore) || numericScore < 0 || numericScore > maxAllowed) {
        return fail(
          `Grade score must be a valid number between 0 and ${maxAllowed}.`,
          400
        );
      }
      intervention.gradeScore = numericScore;
    } else {
      if (intervention.gradeScore === null || intervention.gradeScore === undefined) {
        return fail('A valid numeric grade score is required to grade this task.', 400);
      }
    }

    if (teacherRemarks !== undefined) {
      intervention.teacherRemarks = typeof teacherRemarks === 'string' ? teacherRemarks.trim() : '';
    }

    const nextStatus = status || 'Completed';
    const allowedStatuses = ['Not Started', 'In Progress', 'Submitted', 'Reviewed', 'Completed'];
    if (allowedStatuses.includes(nextStatus)) {
      intervention.status = nextStatus;
    }

    intervention.reviewed = true;
    intervention.gradedAt = new Date();
    intervention.gradedBy = teacher.id;

    await intervention.save();

    await logAudit({
      actorId: teacher.id,
      actorName: teacher.name,
      role: teacher.role,
      action: 'intervention_graded',
      targetType: 'Intervention',
      targetId: intervention._id.toString(),
      meta: {
        studentId: intervention.studentId?._id?.toString() || intervention.studentId?.toString(),
        studentName: (intervention.studentId as any)?.name || 'Learner',
        title: intervention.title,
        status: intervention.status,
        gradeScore: intervention.gradeScore,
        hasRemarks: Boolean(intervention.teacherRemarks),
      },
    });

    return ok({
      id: intervention._id.toString(),
      title: intervention.title,
      status: intervention.status,
      reviewed: intervention.reviewed,
      gradeScore: intervention.gradeScore,
      teacherRemarks: intervention.teacherRemarks,
      gradedAt: intervention.gradedAt,
    });
  } catch (error) {
    if (error instanceof AuthError) return authErrorResponse(error);
    console.error('Grade Intervention API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
