import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, authErrorResponse, AuthError } from '@/lib/auth';
import connectDB from '../../../../../database/db';
import { getTeacherSubject, getTeacherLearnerFilter } from '@/lib/teacherScope';
import { buildClassRecordCohorts } from '@/lib/classRecordCohorts';

/**
 * GET /api/class-record/cohorts
 * Returns dynamic grade levels and sections currently enrolled in LearnerRecord.
 * Scoped to assigned learners when called by a teacher; unrestricted for coordinators/principals.
 */
export async function GET(req: NextRequest) {
  try {
    const actor = await requireAuth(req, ['teacher', 'coordinator', 'principal']);
    await connectDB();

    let matchFilter: Record<string, unknown> = {};
    if (actor.role === 'teacher') {
      const teacherSubject = await getTeacherSubject(actor);
      matchFilter = getTeacherLearnerFilter(actor.id, teacherSubject);
    }

    const { gradeSectionsMap, availableGrades } = await buildClassRecordCohorts(matchFilter);

    return NextResponse.json({
      success: true,
      gradeSectionsMap,
      availableGrades,
      data: {
        gradeSectionsMap,
        availableGrades,
      },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) return authErrorResponse(err);
    console.error('Class Record Cohorts API Error:', err);
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
