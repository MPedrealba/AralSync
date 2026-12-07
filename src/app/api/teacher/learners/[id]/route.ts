import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, authErrorResponse, AuthError } from '@/lib/auth';
import { ok } from '@/lib/api';
import connectDB from '../../../../../../database/db';
import Assessment from '../../../../../../models/Assessment';
import Intervention from '../../../../../../models/Intervention';
import User from '../../../../../../models/User';
import { logAudit } from '@/lib/audit';
import { evaluateGstScore } from '@/lib/reading';
import {
  getTeacherSubject,
  getSubjectFilter,
  getInterventionSubjectFilter,
  type TeacherSubject,
} from '@/lib/teacherScope';
import {
  findLearnerRecordByParam,
  healLearnerPhilIriIfNeeded,
  buildEnrichedLearnerResponse,
  type LearnerRecordDoc,
  type RawAssessmentDoc,
  type RawInterventionDoc,
} from '@/lib/learnerProfileServer';

function isTeacherAssignedToRecord(
  record: LearnerRecordDoc,
  actor: { id: string; role?: string },
  teacherSubject: TeacherSubject
): boolean {
  if (actor.role === 'admin' || actor.role === 'coordinator') return true;
  if (record.assignedTeacherId?.toString() === actor.id) return true;

  const assigned = record.assignedTeachers || {};
  const hasAnySubjectTeacher = Boolean(
    assigned.reading || assigned.english || assigned.filipino || assigned.math || assigned.science
  );
  if (!record.assignedTeacherId && !hasAnySubjectTeacher) return true;

  if (teacherSubject === 'All') {
    return (
      assigned.reading?.toString() === actor.id ||
      assigned.english?.toString() === actor.id ||
      assigned.filipino?.toString() === actor.id ||
      assigned.math?.toString() === actor.id ||
      assigned.science?.toString() === actor.id
    );
  }
  if (teacherSubject === 'Reading' || teacherSubject === 'English' || teacherSubject === 'Filipino') {
    return (
      assigned.reading?.toString() === actor.id ||
      assigned.english?.toString() === actor.id ||
      assigned.filipino?.toString() === actor.id
    );
  }
  if (teacherSubject === 'Math') {
    return assigned.math?.toString() === actor.id;
  }
  if (teacherSubject === 'Science') {
    return assigned.science?.toString() === actor.id;
  }
  return false;
}

/**
 * GET /api/teacher/learners/[id]
 * Full profile for one learner: record, mastery, assessments grouped by type,
 * and interventions. Accepts either the LearnerRecord _id, the Mongo ObjectId
 * of the student's User doc, or the Student Number string.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAuth(req, ['teacher']);

    await connectDB();

    const { id } = await params;
    const requestedSubject = new URL(req.url).searchParams.get('subject');

    let record = await findLearnerRecordByParam(id);

    if (!record) {
      return NextResponse.json({ error: 'Learner not found' }, { status: 404 });
    }

    const teacherSubject = await getTeacherSubject(actor);

    if (!isTeacherAssignedToRecord(record, actor, teacherSubject)) {
      return NextResponse.json({ error: 'Forbidden: You are not assigned to this learner' }, { status: 403 });
    }

    record = await healLearnerPhilIriIfNeeded(record, id);

    const studentId = record.studentId;
    const populateFn = record.populate as (path: string, select?: string) => Promise<LearnerRecordDoc>;

    const [user, assessments, interventions] = await Promise.all([
      populateFn.call(record, 'studentId', 'name username'),
      Assessment.find({ studentId, ...getSubjectFilter(teacherSubject) }).sort({ date: -1 }),
      Intervention.find({ studentId, ...getInterventionSubjectFilter(teacherSubject) }).sort({ assignedDate: -1 }),
    ]);

    const data = await buildEnrichedLearnerResponse({
      record,
      user,
      assessments: assessments as unknown as RawAssessmentDoc[],
      interventions: interventions as unknown as RawInterventionDoc[],
      teacherSubject,
      requestedSubject,
    });

    return ok({
      ...data,
      teacherSubject,
    });
  } catch (error) {
    if (error instanceof AuthError) return authErrorResponse(error);
    console.error('Teacher Learner Detail API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

/**
 * PATCH /api/teacher/learners/[id]
 * Update a learner's profile fields (FR2 "manage"). Syncs the display name on
 * the linked User and validates the risk/mastery enums before saving. This is
 * how a teacher corrects an imported/duplicate record manually.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAuth(req, ['teacher']);
    await connectDB();

    const { id } = await params;
    const body = await req.json();

    const record = await findLearnerRecordByParam(id);
    if (!record) {
      return NextResponse.json({ error: 'Learner not found' }, { status: 404 });
    }

    const teacherSubject = await getTeacherSubject(actor);

    if (!isTeacherAssignedToRecord(record, actor, teacherSubject)) {
      return NextResponse.json({ error: 'Forbidden: You are not assigned to this learner' }, { status: 403 });
    }

    const RISK = ['Low Risk', 'Moderate Risk', 'High Risk', 'Pending Assessment'];
    const MASTERY = ['Beginning', 'Developing', 'Approaching', 'Proficient'];

    if (body.riskLevel !== undefined && !RISK.includes(body.riskLevel)) {
      return NextResponse.json({ error: 'Invalid risk level' }, { status: 400 });
    }
    if (body.masteryStatus !== undefined && !MASTERY.includes(body.masteryStatus)) {
      return NextResponse.json({ error: 'Invalid mastery status' }, { status: 400 });
    }
    if (body.gradeLevel !== undefined && body.gradeLevel !== null && body.gradeLevel !== '') {
      const g = Number(body.gradeLevel);
      if (Number.isNaN(g)) {
        return NextResponse.json({ error: 'Invalid grade level' }, { status: 400 });
      }
      body.gradeLevel = g;
    }

    const recordFields = [
      'gradeLevel',
      'section',
      'studentNumber',
      'guardian',
      'contact',
      'address',
      'riskLevel',
      'masteryStatus',
    ];
    for (const f of recordFields) {
      if (body[f] !== undefined) record[f] = body[f] === '' ? undefined : body[f];
    }

    if (body.gstScore !== undefined) {
      if (body.gstScore === null || body.gstScore === '') {
        record.gstScore = null;
        record.gstStatus = 'Unassessed';
        record.recommendedStartingLevel = null;
        record.needsIndividualAssessment = false;
      } else {
        const rawScore = Number(body.gstScore);
        if (Number.isNaN(rawScore) || rawScore < 0 || rawScore > 40) {
          return NextResponse.json({ error: 'GST score must be a number between 0 and 40.' }, { status: 400 });
        }
        const effectiveGrade = body.gradeLevel ? Number(body.gradeLevel) : (record.gradeLevel || 7);
        const gstEval = evaluateGstScore(rawScore, effectiveGrade);
        record.gstScore = rawScore;
        record.gstStatus = gstEval.gstStatus;
        record.recommendedStartingLevel = gstEval.recommendedStartingGrade;
        record.needsIndividualAssessment = !gstEval.isGradeReady;
      }
    }
    if (record.save) await record.save();

    if (record.studentId) {
      const userUpdates: Record<string, string> = {};
      if (body.name && body.name.trim()) userUpdates.name = body.name.trim();
      if (body.studentNumber && body.studentNumber.trim()) userUpdates.username = body.studentNumber.trim();
      if (Object.keys(userUpdates).length > 0) {
        await User.findByIdAndUpdate(record.studentId, userUpdates);
      }
    }

    const updatedUser = record.studentId ? await User.findById(record.studentId).lean() : null;

    await logAudit({
      actorId: actor.id,
      actorName: actor.name,
      role: 'teacher',
      action: 'learner_update',
      targetType: 'LearnerRecord',
      targetId: String(record._id),
      meta: { fields: Object.keys(body) },
    });

    return ok({
      id: String(record._id),
      name: updatedUser?.name || record.name,
      section: record.section,
      gradeLevel: record.gradeLevel,
      studentNumber: record.studentNumber,
    });
  } catch (error) {
    if (error instanceof AuthError) return authErrorResponse(error);
    console.error('Teacher Learner Update API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}