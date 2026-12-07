import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, authErrorResponse, AuthError } from '@/lib/auth';
import { ok } from '@/lib/api';
import connectDB from '../../../../../../database/db';
import Assessment from '../../../../../../models/Assessment';
import Intervention from '../../../../../../models/Intervention';
import {
  findLearnerRecordByParam,
  healLearnerPhilIriIfNeeded,
  buildEnrichedLearnerResponse,
  type LearnerRecordDoc,
  type RawAssessmentDoc,
  type RawInterventionDoc,
} from '@/lib/learnerProfileServer';

/**
 * GET /api/coordinator/learners/[id]
 * Full learner growth & diagnostic profile for coordinators/principals,
 * supporting an optional ?subject=Reading|Math|Science|All query parameter.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req, ['coordinator', 'principal']);
    await connectDB();

    const { id } = await params;
    const requestedSubject = new URL(req.url).searchParams.get('subject') || 'All';

    let record = await findLearnerRecordByParam(id);
    if (!record) {
      return NextResponse.json({ error: 'Learner not found' }, { status: 404 });
    }

    record = await healLearnerPhilIriIfNeeded(record, id);

    const studentId = record.studentId;
    const populateFn = record.populate as (path: string, select?: string) => Promise<LearnerRecordDoc>;
    const [user, assessments, interventions] = await Promise.all([
      populateFn.call(record, 'studentId', 'name username'),
      Assessment.find({ studentId }).sort({ date: -1 }),
      Intervention.find({ studentId }).sort({ assignedDate: -1 }),
    ]);

    const data = await buildEnrichedLearnerResponse({
      record,
      user,
      assessments: assessments as unknown as RawAssessmentDoc[],
      interventions: interventions as unknown as RawInterventionDoc[],
      teacherSubject: 'All',
      requestedSubject,
    });

    return ok(data);
  } catch (error) {
    if (error instanceof AuthError) return authErrorResponse(error);
    console.error('Coordinator Learner Detail API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
