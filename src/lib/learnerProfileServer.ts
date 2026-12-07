import { Types } from 'mongoose';
import LearnerRecord from '../../models/LearnerRecord';
import AnswerKey from '../../models/AnswerKey';
import Assessment from '../../models/Assessment';
import {
  analyzeIndividualAssessment,
  buildStudentGrowthProfile,
  resolveAssessmentCategory,
  type AnswerKeyLike,
  type AssessmentLike,
  type InterventionLike,
  type LearnerRecordLike,
} from './studentGrowthAnalytics';
import { syncLearnerPhilIriMetrics } from './philIriSync';

const READING_SUBJS = new Set([
  'Reading',
  'English',
  'Filipino',
  'Reading - English',
  'Reading - Filipino',
]);

export interface LearnerRecordDoc extends LearnerRecordLike {
  _id: Types.ObjectId | string;
  studentId?: { _id?: Types.ObjectId | string; name?: string; username?: string } | Types.ObjectId | string | null;
  studentNumber?: string;
  gradeLevel?: number;
  section?: string;
  guardian?: string;
  contact?: string;
  address?: string;
  masteryStatus?: string;
  riskLevel?: string;
  oralReadingAccuracy?: number | null;
  oralReadingWpm?: number | null;
  oralReadingWer?: number | null;
  oralReadingLevel?: string | null;
  comprehensionScore?: number | null;
  comprehensionLevel?: string | null;
  philIriStatus?: string;
  lastReadingAssessmentDate?: Date | string | null;
  recommendedStartingLevel?: number | null;
  needsIndividualAssessment?: boolean;
  assignedTeacherId?: Types.ObjectId | string | null;
  assignedTeachers?: Record<string, Types.ObjectId | string | null>;
  populate?: (path: string, select?: string) => Promise<LearnerRecordDoc>;
  save?: () => Promise<unknown>;
  [key: string]: unknown;
}

export interface RawAssessmentDoc extends AssessmentLike {
  _id: Types.ObjectId | string;
  pauses?: number | null;
  wer?: number | null;
  mcTotal?: number | null;
  writtenScore?: number | null;
  writtenMax?: number | null;
  gradingStatus?: string | null;
  writtenItems?: Array<{ index: number; prompt: string; max: number }>;
  omrSheetUrl?: string | null;
  deliveryMode?: string | null;
  timeSpentSec?: number | null;
  status?: string | null;
  notes?: string | null;
  comprehensionLevel?: string | null;
  durationSec?: number | null;
}

export interface RawInterventionDoc extends InterventionLike {
  _id: Types.ObjectId | string;
  type?: string | null;
  dueDate?: Date | string | null;
  teacherRemarks?: string | null;
  submissionText?: string | null;
  submissionFileUrl?: string | null;
  workbookUrl?: string | null;
  pageStart?: number | null;
  pageEnd?: number | null;
  sessionInfo?: string | null;
}

/**
 * Resolves a LearnerRecord by document _id, linked studentId, or studentNumber string.
 */
export async function findLearnerRecordByParam(id: string): Promise<LearnerRecordDoc | null> {
  if (Types.ObjectId.isValid(id)) {
    const byId = (await LearnerRecord.findById(id)) as LearnerRecordDoc | null;
    if (byId) return byId;
    return (await LearnerRecord.findOne({ studentId: id })) as LearnerRecordDoc | null;
  }
  return (await LearnerRecord.findOne({ studentNumber: id })) as LearnerRecordDoc | null;
}

/**
 * Re-syncs stale cached Phil-IRI metrics on a LearnerRecord when the learner has
 * Stage 2 reading assessments or cached comprehension/combined values that may have
 * been poisoned by legacy OMR-over-comprehension scoring.
 */
export async function healLearnerPhilIriIfNeeded(
  record: LearnerRecordDoc,
  lookupId: string
): Promise<LearnerRecordDoc> {
  const rawId =
    record.studentId && typeof record.studentId === 'object' && '_id' in record.studentId
      ? (record.studentId as { _id?: Types.ObjectId | string })._id
      : record.studentId;
  if (!rawId) return record;

  const needsCheck =
    Boolean(
      record.comprehensionLevel ||
        record.combinedReadingLevel ||
        record.comprehensionScore != null
    ) ||
    Boolean(
      await Assessment.exists({
        studentId: rawId,
        type: { $in: ['READING_FLUENCY', 'COMPREHENSION'] },
      })
    );

  if (!needsCheck) return record;

  await syncLearnerPhilIriMetrics(rawId as Types.ObjectId | string).catch(() => {});
  const refreshed = await findLearnerRecordByParam(lookupId);
  return refreshed || record;
}

function matchesRequestedSubject(itemSubject: string | undefined | null, scope: string): boolean {
  if (!scope || scope === 'All') return true;
  const raw = String(itemSubject || '').trim();
  if (scope === 'Reading') {
    return READING_SUBJS.has(raw) || /reading|english|filipino/i.test(raw);
  }
  if (scope === 'Filipino') {
    return raw === 'Filipino' || raw === 'Reading - Filipino';
  }
  if (scope === 'English') {
    return raw === 'English' || raw === 'Reading' || raw === 'Reading - English';
  }
  if (scope === 'Math') {
    return /math|numeracy/i.test(raw);
  }
  if (scope === 'Science') {
    return /science/i.test(raw);
  }
  return raw.toLowerCase() === scope.toLowerCase();
}

function extractKeyAnswerLetters(keyDoc?: AnswerKeyLike | null): string[] {
  if (!keyDoc) return [];
  const raw = Array.isArray(keyDoc.answers)
    ? keyDoc.answers
    : Array.isArray(keyDoc.answerLetters)
    ? keyDoc.answerLetters
    : [];
  const letters = raw.map((item: unknown) => {
    if (!item) return '';
    if (typeof item === 'string') return item.trim().toUpperCase().slice(0, 1);
    if (typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const val = obj.correctKey || obj.correctAnswer || obj.letter || obj.answer || '';
      return String(val).trim().toUpperCase().slice(0, 1);
    }
    return '';
  });
  if (letters.some(Boolean)) return letters;
  if (Array.isArray(keyDoc.questions)) {
    return keyDoc.questions.map((q) =>
      String(q?.correctAnswer || q?.answer || '').trim().toUpperCase().slice(0, 1)
    );
  }
  return [];
}

export async function buildEnrichedLearnerResponse(params: {
  record: LearnerRecordDoc;
  user: LearnerRecordDoc;
  assessments: RawAssessmentDoc[];
  interventions: RawInterventionDoc[];
  teacherSubject: string;
  requestedSubject?: string | null;
}) {
  const { record, user, assessments, interventions, teacherSubject, requestedSubject } = params;

  const effectiveScope =
    teacherSubject !== 'All'
      ? teacherSubject
      : requestedSubject && ['Reading', 'Math', 'Science', 'English', 'Filipino', 'All'].includes(requestedSubject)
      ? requestedSubject
      : 'All';

  const scopedAssessments =
    effectiveScope === 'All'
      ? assessments
      : assessments.filter((a) =>
          matchesRequestedSubject(
            a.subject || (a.type === 'READING_FLUENCY' || a.type === 'COMPREHENSION' ? 'Reading' : ''),
            effectiveScope
          )
        );

  const scopedInterventions =
    effectiveScope === 'All'
      ? interventions
      : interventions.filter((i) =>
          matchesRequestedSubject(i.subject || i.category, effectiveScope)
        );

  const answerKeyIds = [
    ...new Set(
      scopedAssessments
        .map((a) => (a.answerKeyRef ? String(a.answerKeyRef) : null))
        .filter((id): id is string => Boolean(id && Types.ObjectId.isValid(id)))
    ),
  ];

  const keyDocs =
    answerKeyIds.length > 0
      ? ((await AnswerKey.find({ _id: { $in: answerKeyIds } }).lean()) as AnswerKeyLike[])
      : [];
  const answerKeysById: Record<string, AnswerKeyLike> = {};
  for (const k of keyDocs) {
    answerKeysById[String(k._id)] = k;
  }

  const omrAssessments = scopedAssessments
    .filter((a) => a.type === 'OMR')
    .map((a) => {
      const category = resolveAssessmentCategory(a);
      const keyDoc = a.answerKeyRef ? answerKeysById[String(a.answerKeyRef)] : undefined;
      return {
        id: String(a._id),
        date: a.date,
        title: a.title || 'OMR Scan',
        subject: a.subject || (teacherSubject !== 'All' ? teacherSubject : 'General'),
        score: a.score ?? 0,
        mastery: a.masteryLevel || '—',
        category,
        assessmentCategory: category,
        omrSheetUrl: a.omrSheetUrl || null,
        detectedAnswers: a.detectedAnswers || [],
        studentAnswers: a.studentAnswers || a.detectedAnswers || [],
        answerKeyAnswers: extractKeyAnswerLetters(keyDoc),
        totalItems: a.totalItems ?? null,
        scoredItems: a.scoredItems ?? null,
        mcTotal: a.mcTotal ?? null,
        writtenScore: a.writtenScore ?? 0,
        writtenMax: a.writtenMax ?? 0,
        gradingStatus: a.gradingStatus || 'complete',
        writtenItems: a.writtenItems || [],
        writtenItemResults: a.writtenItemResults || [],
        topics: Array.isArray(a.topics) ? a.topics : [],
        deliveryMode: a.deliveryMode || 'paper',
        timeSpentSec: a.timeSpentSec || 0,
        analysis: analyzeIndividualAssessment(a, keyDoc),
      };
    });

  const preAssessments = omrAssessments.filter((a) => a.category === 'pre-test');
  const postAssessments = omrAssessments.filter((a) => a.category === 'post-test');

  const prePostGrowth = {
    hasData: preAssessments.length > 0 || postAssessments.length > 0,
    baselineScore: preAssessments.length > 0 ? preAssessments[preAssessments.length - 1].score : null,
    postTestScore: postAssessments.length > 0 ? postAssessments[0].score : null,
    gainDelta: null as number | null,
    gainStatus: 'no_data' as 'improved' | 'declined' | 'maintained' | 'no_data' | 'pending_post',
    preTestDate: preAssessments.length > 0 ? preAssessments[preAssessments.length - 1].date : null,
    postTestDate: postAssessments.length > 0 ? postAssessments[0].date : null,
    bySubject: {} as Record<
      string,
      { baseline: number | null; postTest: number | null; delta: number | null; status: string }
    >,
  };

  if (prePostGrowth.baselineScore != null && prePostGrowth.postTestScore != null) {
    prePostGrowth.gainDelta = Math.round(prePostGrowth.postTestScore - prePostGrowth.baselineScore);
    prePostGrowth.gainStatus =
      prePostGrowth.gainDelta > 0
        ? 'improved'
        : prePostGrowth.gainDelta < 0
        ? 'declined'
        : 'maintained';
  } else if (prePostGrowth.baselineScore != null && prePostGrowth.postTestScore == null) {
    prePostGrowth.gainStatus = 'pending_post';
  }

  const growthSubjects: ('Math' | 'Reading' | 'Science')[] =
    effectiveScope === 'Reading' || effectiveScope === 'English' || effectiveScope === 'Filipino'
      ? ['Reading']
      : effectiveScope === 'Math'
      ? ['Math']
      : effectiveScope === 'Science'
      ? ['Science']
      : ['Math', 'Reading', 'Science'];

  growthSubjects.forEach((subj) => {
    const matchesSubj = (aSubj: string) =>
      subj === 'Reading' ? READING_SUBJS.has(aSubj) : aSubj === subj;
    const subPre = omrAssessments.filter((a) => matchesSubj(a.subject) && a.category === 'pre-test');
    const subPost = omrAssessments.filter((a) => matchesSubj(a.subject) && a.category === 'post-test');
    const bScore = subPre.length > 0 ? subPre[subPre.length - 1].score : null;
    const pScore = subPost.length > 0 ? subPost[0].score : null;
    const delta = bScore != null && pScore != null ? Math.round(pScore - bScore) : null;
    const status =
      delta != null
        ? delta > 0
          ? 'improved'
          : delta < 0
          ? 'declined'
          : 'maintained'
        : bScore != null
        ? 'pending_post'
        : 'not_started';
    prePostGrowth.bySubject[subj] = {
      baseline: bScore,
      postTest: pScore,
      delta,
      status,
    };
  });

  const readingAssessments = scopedAssessments
    .filter((a) => a.type === 'READING_FLUENCY')
    .map((a) => ({
      id: String(a._id),
      date: a.date,
      subject: a.subject || 'Reading',
      score: a.score ?? a.accuracy ?? null,
      accuracy: a.accuracy != null ? `${a.accuracy}%` : '—',
      accuracyValue: a.accuracy ?? null,
      fluency: a.wpm ?? a.score,
      wpm: a.wpm ?? null,
      wer: a.wer ?? null,
      wordsErr: a.accuracy != null ? `${(100 - a.accuracy).toFixed(1)}%` : '—',
      pauses: a.pauses ?? 0,
      hesitations: a.hesitations ?? null,
      longestPause: a.longestPause ?? null,
      stutterCount: a.stutterCount ?? null,
      title: a.title || 'Oral Reading Fluency',
      masteryLevel: a.masteryLevel || null,
      combinedLevel: a.combinedLevel || null,
      status: a.status || 'pending',
      assessmentCategory: resolveAssessmentCategory(a),
      miscueBreakdown: a.miscueBreakdown ?? null,
      miscueTotal: a.miscueTotal ?? null,
      miscueItems: a.miscueItems || [],
      comprehension: a.comprehension || null,
      comprehensionScore: a.comprehensionScore ?? null,
      comprehensionLevel: a.comprehensionLevel || null,
      notes: a.notes || '',
      analysis: analyzeIndividualAssessment(a),
    }));

  const comprehensionAssessments = scopedAssessments
    .filter((a) => a.type === 'COMPREHENSION')
    .map((a) => {
      const keyDoc = a.answerKeyRef ? answerKeysById[String(a.answerKeyRef)] : undefined;
      return {
        id: String(a._id),
        date: a.date,
        title: a.title || a.passageTitle || 'Comprehension Check',
        passage: a.passageTitle || a.title || 'Passage',
        subject: a.subject || 'Reading',
        score: a.score,
        totalItems: a.totalItems ?? null,
        scoredItems: a.scoredItems ?? null,
        wpm: a.wpm ?? null,
        durationSec: a.durationSec ?? null,
        mastery: a.masteryLevel,
        status: a.status || 'pending',
        subskills: a.subskills || [],
        analysis: analyzeIndividualAssessment(a, keyDoc),
      };
    });

  const growthAnalytics = buildStudentGrowthProfile({
    learnerRecord: record,
    assessments: scopedAssessments,
    interventions: scopedInterventions,
    answerKeysById,
    subjectScope: effectiveScope,
  });

  const populatedStudent =
    user.studentId &&
    typeof user.studentId === 'object' &&
    !(user.studentId instanceof Types.ObjectId)
      ? (user.studentId as { _id?: Types.ObjectId | string; name?: string; username?: string })
      : null;
  const resolvedStudentId = String(
    (populatedStudent ? populatedStudent._id : record.studentId) || ''
  );

  return {
    id: String(record._id),
    studentId: resolvedStudentId,
    teacherSubject,
    activeSubjectScope: effectiveScope,
    learner: {
      name: populatedStudent?.name || 'Unknown',
      studentNumber: record.studentNumber || populatedStudent?.username || '',
      gradeLevel: record.gradeLevel,
      section: record.section,
      guardian: record.guardian || '',
      contact: record.contact || '',
      address: record.address || '',
    },
    performanceLevel: record.masteryStatus || '—',
    riskClassification: record.riskLevel || '—',
    philIri: {
      readingLevel: record.readingLevel || 'Not Assessed',
      oralReadingAccuracy: record.oralReadingAccuracy ?? null,
      oralReadingWpm: record.oralReadingWpm ?? null,
      oralReadingWer: record.oralReadingWer ?? null,
      oralReadingLevel: record.oralReadingLevel || null,
      comprehensionScore: record.comprehensionScore ?? null,
      comprehensionLevel: record.comprehensionLevel || null,
      combinedReadingLevel: record.combinedReadingLevel || null,
      status: record.philIriStatus || 'unassessed',
      lastAssessmentDate: record.lastReadingAssessmentDate || null,
      gstScore: record.gstScore ?? null,
      gstStatus: record.gstStatus || 'Unassessed',
      recommendedStartingLevel: record.recommendedStartingLevel ?? null,
      needsIndividualAssessment: Boolean(record.needsIndividualAssessment),
    },
    philIriEnglish: record.philIriEnglish || null,
    philIriFilipino: record.philIriFilipino || null,
    omrAssessments,
    prePostGrowth,
    readingAssessments,
    comprehensionAssessments,
    interventions: scopedInterventions.map((i) => ({
      id: String(i._id),
      title: i.title,
      category: i.category,
      subject: i.subject || i.category || 'Reading',
      type: i.type,
      status: i.status,
      weakness: i.weakness || null,
      assignedDate: i.assignedDate,
      dueDate: i.dueDate || null,
      maxPoints: i.maxPoints ?? 100,
      gradeScore: i.gradeScore ?? null,
      teacherRemarks: i.teacherRemarks || '',
      submissionText: i.submissionText || '',
      submissionFileUrl: i.submissionFileUrl || null,
      submittedAt: i.submittedAt || null,
      gradedAt: i.gradedAt || null,
      workbookUrl: i.workbookUrl || null,
      pageStart: i.pageStart ?? null,
      pageEnd: i.pageEnd ?? null,
      sessionInfo: i.sessionInfo || null,
    })),
    growthAnalytics,
  };
}
