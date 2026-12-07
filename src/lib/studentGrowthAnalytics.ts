/**
 * Pure student growth and per-result diagnostic analytics helper.
 * Contains no server-only or Mongoose dependencies so it can be shared across
 * Next.js API routes, client components, and Node unit tests.
 */

export type StrengthTier = 'Strong' | 'Developing' | 'Weak';

export interface SubskillBreakdownItem {
  name: string;
  category: 'domain' | 'topic' | 'section' | 'fluency' | 'competency';
  correct: number;
  total: number;
  score: number;
  status: string;
  tier: StrengthTier;
}

export interface DifficultyBreakdownItem {
  difficulty: 'Easy' | 'Average' | 'Hard';
  correct: number;
  total: number;
  score: number;
}

export interface ItemDiagnosticEntry {
  itemNumber: number;
  prompt: string;
  topic: string;
  competencyCode: string;
  difficulty: string;
  mode: 'mc' | 'written';
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean | null;
  pointsEarned: number;
  pointsMax: number;
  matchType?: string;
  remediationNote?: string;
}

export interface WrittenItemResultInput {
  index: number;
  prompt?: string;
  score: number;
  max?: number;
  matchType?: string;
  conceptBadge?: string;
  teacherRemediationNote?: string;
}

export interface AnswerKeyQuestionLike {
  number?: number;
  prompt?: string;
  question?: string;
  topic?: string;
  competency?: string;
  competencyCode?: string;
  difficulty?: string;
  domain?: string;
  category?: string;
  mode?: string;
  correctAnswer?: string;
  answer?: string;
}

export interface AnswerKeySectionLike {
  partNumber?: string;
  title?: string;
  topic?: string;
  passageTitle?: string;
  startItem?: number;
  endItem?: number;
}

export interface AnswerKeyWrittenMetaLike {
  index?: number;
  prompt?: string;
  max?: number;
}

export interface AnswerKeyLike {
  _id?: unknown;
  subject?: string | null;
  topic?: string | null;
  topics?: string[] | null;
  items?: number | null;
  totalItems?: number | null;
  answers?: unknown;
  answerLetters?: unknown;
  modes?: string[] | null;
  writtenItems?: AnswerKeyWrittenMetaLike[] | null;
  questions?: AnswerKeyQuestionLike[] | null;
  sections?: AnswerKeySectionLike[] | null;
}

export interface MiscueItemLike {
  type?: string;
  expected?: string | null;
  spoken?: string | null;
}

export interface StoredSubskillLike {
  name?: string;
  category?: string;
  status?: string;
  score?: number;
  correct?: number;
  total?: number;
}

export interface AssessmentLike {
  _id?: unknown;
  id?: string;
  type?: string;
  subject?: string | null;
  title?: string | null;
  passageTitle?: string | null;
  assessmentCategory?: string | null;
  assessmentType?: string | null;
  score?: number | null;
  accuracy?: number | null;
  wpm?: number | null;
  hesitations?: number | null;
  longestPause?: number | null;
  stutterCount?: number | null;
  wordsAttempted?: number | null;
  miscueTotal?: number | null;
  miscueBreakdown?: Record<string, unknown> | null;
  miscueItems?: MiscueItemLike[] | null;
  masteryLevel?: string | null;
  combinedLevel?: string | null;
  competency?: string | null;
  topics?: string[] | null;
  scoredItems?: number | null;
  totalItems?: number | null;
  answerKeyRef?: unknown;
  detectedAnswers?: Array<string | null> | null;
  studentAnswers?: Array<string | null> | null;
  writtenItemResults?: WrittenItemResultInput[] | null;
  subskills?: StoredSubskillLike[] | null;
  status?: string | null;
  comprehensionScore?: number | null;
  comprehension?: {
    score?: number | null;
    correctAnswers?: number | null;
    totalQuestions?: number | null;
    questions?: Array<{ id?: number | string; question?: string; category?: string; domain?: string }>;
    answers?: Record<string | number, unknown> | unknown[] | null;
  } | null;
  date?: Date | string | null;
  createdAt?: Date | string | null;
}

export interface InterventionLike {
  _id?: unknown;
  id?: string;
  title?: string | null;
  category?: string | null;
  subject?: string | null;
  weakness?: string | null;
  status?: string | null;
  gradeScore?: number | string | null;
  maxPoints?: number | null;
  assignedDate?: Date | string | null;
  submittedAt?: Date | string | null;
  gradedAt?: Date | string | null;
}

export interface LearnerRecordLike {
  gstScore?: number | null;
  gstStatus?: string | null;
  readingLevel?: string | null;
  combinedReadingLevel?: string | null;
  philIriEnglish?: {
    gstScore?: number | null;
    gstStatus?: string | null;
    readingLevel?: string | null;
    combinedLevel?: string | null;
  } | null;
  philIriFilipino?: {
    gstScore?: number | null;
    gstStatus?: string | null;
    readingLevel?: string | null;
    combinedLevel?: string | null;
  } | null;
}

export interface IndividualAssessmentAnalysis {
  strengths: SubskillBreakdownItem[];
  developing: SubskillBreakdownItem[];
  weaknesses: SubskillBreakdownItem[];
  topicBreakdown: SubskillBreakdownItem[];
  difficultyBreakdown: DifficultyBreakdownItem[];
  selectionBreakdown: SubskillBreakdownItem[];
  itemMatrix: ItemDiagnosticEntry[];
  readingInsights: {
    dominantMiscue: string | null;
    miscueCounts: Record<string, number>;
    sampleErrors: Array<{ type: string; expected: string; spoken: string }>;
    hesitations: number | null;
    longestPause: number | null;
    stutterCount: number | null;
    wpm: number | null;
    accuracy: number | null;
  } | null;
  summaryText: string;
}

export interface GrowthTimelinePoint {
  id: string;
  date: string;
  shortDate: string;
  label: string;
  kind: 'assessment' | 'intervention';
  category: string;
  subject: string;
  score: number;
  rawDisplay: string;
  accuracy: number | null;
  wpm: number | null;
  masteryLevel: string;
}

export interface AggregatedTopicMetric {
  name: string;
  category: string;
  subject: string;
  score: number;
  correct: number;
  total: number;
  attempts: number;
  firstScore: number;
  latestScore: number;
  trendDelta: number | null;
  tier: StrengthTier;
  status: string;
}

export interface StudentGrowthProfile {
  overview: {
    baselineScore: number | null;
    baselineDate: string | null;
    postTestScore: number | null;
    postTestDate: string | null;
    prePostDelta: number | null;
    prePostStatus: 'improved' | 'declined' | 'maintained' | 'pending_post' | 'no_data';
    firstScore: number | null;
    latestScore: number | null;
    firstToLatestDelta: number | null;
    overallAvgScore: number | null;
    totalEvaluations: number;
    totalInterventions: number;
    completedInterventions: number;
    gradedInterventions: number;
    avgInterventionPct: number | null;
    interventionCompletionPct: number;
    trend: 'improving' | 'declining' | 'steady' | 'insufficient_data';
    readingGrowth: {
      gstScore: number | null;
      gstStatus: string;
      oralAccuracyFirst: number | null;
      oralAccuracyLatest: number | null;
      oralAccuracyDelta: number | null;
      wpmFirst: number | null;
      wpmLatest: number | null;
      wpmDelta: number | null;
      compFirst: number | null;
      compLatest: number | null;
      compDelta: number | null;
      currentReadingLevel: string;
    };
  };
  timeline: GrowthTimelinePoint[];
  strengths: AggregatedTopicMetric[];
  developing: AggregatedTopicMetric[];
  weaknesses: AggregatedTopicMetric[];
  allTopicMetrics: AggregatedTopicMetric[];
  difficultySummary: DifficultyBreakdownItem[];
  readingDiagnostic: {
    hasData: boolean;
    comprehensionDomains: AggregatedTopicMetric[];
    miscueTotals: Record<string, number>;
    dominantMiscue: string | null;
    avgHesitations: number | null;
    maxLongestPause: number | null;
    totalStutters: number;
    sampleMissedWords: Array<{ type: string; expected: string; spoken: string }>;
  };
  narrative: {
    headline: string;
    growthSummary: string;
    strengthSummary: string;
    focusSummary: string;
  };
}

const READING_SUBJECTS = new Set([
  'Reading',
  'English',
  'Filipino',
  'Reading - English',
  'Reading - Filipino',
]);

export function normalizeSubjectDisplay(subject?: string | null): string {
  const s = String(subject || '').trim();
  if (!s) return 'General';
  if (READING_SUBJECTS.has(s) || /reading|english|filipino/i.test(s)) return 'Reading';
  if (/math|numeracy/i.test(s)) return 'Math';
  if (/science/i.test(s)) return 'Science';
  return s;
}

export function isReadingLikeSubject(subject?: string | null): boolean {
  return normalizeSubjectDisplay(subject) === 'Reading';
}

export function resolveAssessmentCategory(assessment: {
  assessmentCategory?: string | null;
  assessmentType?: string | null;
  title?: string | null;
}): 'pre-test' | 'post-test' | 'exam' | 'quiz' | 'gst' {
  const explicit = String(assessment?.assessmentCategory || assessment?.assessmentType || '').toLowerCase();
  if (explicit === 'pre-test' || explicit === 'post-test' || explicit === 'exam' || explicit === 'quiz' || explicit === 'gst') {
    return explicit;
  }
  const title = String(assessment?.title || '').toLowerCase();
  if (title.includes('gst') || title.includes('group screening')) return 'gst';
  if (title.includes('pre-test') || title.includes('pretest') || title.includes('baseline')) return 'pre-test';
  if (title.includes('post-test') || title.includes('posttest') || title.includes('endline')) return 'post-test';
  if (title.includes('exam') || title.includes('periodical')) return 'exam';
  return 'quiz';
}

export function strengthTierOf(pct: number): StrengthTier {
  if (pct >= 75) return 'Strong';
  if (pct >= 50) return 'Developing';
  return 'Weak';
}

export function statusFromScore(pct: number, subject?: string | null): string {
  if (isReadingLikeSubject(subject)) {
    if (pct >= 80) return 'Independent';
    if (pct >= 59) return 'Instructional';
    return 'Frustration';
  }
  if (pct >= 90) return 'Proficient';
  if (pct >= 75) return 'Approaching';
  if (pct >= 50) return 'Developing';
  return 'Beginning';
}

/** Phil-IRI 2024 comprehension level band from comprehension score %. */
export function philIriComprehensionBand(
  score: number
): 'Independent' | 'Instructional' | 'Frustration' {
  if (score >= 80) return 'Independent';
  if (score >= 59) return 'Instructional';
  return 'Frustration';
}

/** Phil-IRI 2024 oral reading level band from accuracy %. */
export function philIriOralBand(
  accuracy: number,
  fallbackOralLevel?: string | null
): 'Independent' | 'Instructional' | 'Frustration' | 'Non-Reader' {
  if (fallbackOralLevel === 'Non-Reader') return 'Non-Reader';
  if (accuracy >= 97) return 'Independent';
  if (accuracy >= 90) return 'Instructional';
  return 'Frustration';
}

/** Phil-IRI 2024 4-quadrant joint combined level (strictest measure wins). */
export function philIriCombinedBand(
  oralAccuracy: number | null,
  compScore: number | null,
  fallbackOralLevel?: string | null
): 'Independent' | 'Instructional' | 'Frustration' | 'Non-Reader' | null {
  if (oralAccuracy == null && compScore == null) return null;
  const oral = oralAccuracy != null ? philIriOralBand(oralAccuracy, fallbackOralLevel) : null;
  const comp = compScore != null ? philIriComprehensionBand(compScore) : null;
  if (oral && comp) {
    if (oral === 'Non-Reader') return 'Non-Reader';
    if (oral === 'Independent' && comp === 'Independent') return 'Independent';
    if (oral === 'Frustration' || comp === 'Frustration') return 'Frustration';
    return 'Instructional';
  }
  return oral || comp;
}

function filterPreferredPhilIriDocs<T extends AssessmentLike>(docs: T[]): T[] {
  const nonFlagged = docs.filter((a) => a?.status !== 'flagged');
  const approved = nonFlagged.filter((a) => a?.status === 'approved');
  return approved.length > 0 ? approved : nonFlagged;
}

function normalizeDifficulty(raw?: string | null): 'Easy' | 'Average' | 'Hard' {
  const d = String(raw || '').toLowerCase().trim();
  if (d === 'easy') return 'Easy';
  if (d === 'hard' || d === 'difficult') return 'Hard';
  return 'Average';
}

function normalizeKeyLetters(keyDoc?: AnswerKeyLike | null): string[] {
  if (!keyDoc) return [];
  const raw = Array.isArray(keyDoc.answers)
    ? keyDoc.answers
    : Array.isArray(keyDoc.answerLetters)
    ? keyDoc.answerLetters
    : [];
  const normalized = raw.map((item: unknown) => {
    if (!item) return '';
    if (typeof item === 'string') return item.trim().toUpperCase().slice(0, 1);
    if (typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const val = obj.correctKey || obj.correctAnswer || obj.letter || obj.answer || '';
      return String(val).trim().toUpperCase().slice(0, 1);
    }
    return '';
  });
  if (normalized.length > 0 && normalized.some(Boolean)) {
    return normalized;
  }
  if (Array.isArray(keyDoc.questions)) {
    return keyDoc.questions.map((q) =>
      String(q?.correctAnswer || q?.answer || '').trim().toUpperCase().slice(0, 1)
    );
  }
  return [];
}

function resolveSectionForItem(
  sections: AnswerKeySectionLike[],
  itemNumber: number
): AnswerKeySectionLike | null {
  if (!Array.isArray(sections) || sections.length === 0) return null;
  return (
    sections.find(
      (s) =>
        typeof s?.startItem === 'number' &&
        typeof s?.endItem === 'number' &&
        itemNumber >= s.startItem &&
        itemNumber <= s.endItem
    ) || null
  );
}

function cleanTopicLabel(raw?: string | null, fallback = 'General Assessment'): string {
  const str = String(raw || '').trim();
  if (!str || /^all topics$/i.test(str)) return fallback;
  return (
    str
      .replace(/^part\s+[ivxlcdm]+\s*:\s*/i, '')
      .replace(/\s*\(items?\s+\d+.*?\)$/i, '')
      .trim() || fallback
  );
}

/**
 * Computes item-level matrix, topic/domain breakdown, selection breakdown, and
 * difficulty breakdown for an OMR or CBT assessment linked to an AnswerKey.
 */
export function computeAnswerKeyDiagnostics(
  keyDoc: AnswerKeyLike | null | undefined,
  studentAnswers: Array<string | null | undefined>,
  options?: {
    fallbackSubject?: string | null;
    fallbackCompetency?: string | null;
    writtenItemResults?: WrittenItemResultInput[];
  }
): {
  subskills: SubskillBreakdownItem[];
  difficultyBreakdown: DifficultyBreakdownItem[];
  selectionBreakdown: SubskillBreakdownItem[];
  itemMatrix: ItemDiagnosticEntry[];
} {
  const keyLetters = normalizeKeyLetters(keyDoc);
  const questions: AnswerKeyQuestionLike[] = Array.isArray(keyDoc?.questions) ? keyDoc.questions : [];
  const sections: AnswerKeySectionLike[] = Array.isArray(keyDoc?.sections) ? keyDoc.sections : [];
  const modes: string[] = Array.isArray(keyDoc?.modes) ? keyDoc.modes : [];
  const writtenItems: AnswerKeyWrittenMetaLike[] = Array.isArray(keyDoc?.writtenItems)
    ? keyDoc.writtenItems
    : [];
  const subject = keyDoc?.subject || options?.fallbackSubject || 'General';
  const fallbackTopic = cleanTopicLabel(
    keyDoc?.topic ||
      (Array.isArray(keyDoc?.topics) && keyDoc.topics[0]) ||
      options?.fallbackCompetency,
    normalizeSubjectDisplay(subject)
  );

  const totalItems = Math.max(
    keyLetters.length,
    questions.length,
    studentAnswers.length,
    Number(keyDoc?.totalItems || keyDoc?.items || 0)
  );

  const topicMap = new Map<
    string,
    { category: SubskillBreakdownItem['category']; earned: number; possible: number; correct: number; total: number }
  >();
  const diffMap = new Map<'Easy' | 'Average' | 'Hard', { earned: number; possible: number }>();
  const sectionMap = new Map<string, { earned: number; possible: number; correct: number; total: number }>();
  const itemMatrix: ItemDiagnosticEntry[] = [];

  const writtenByIndex = new Map<number, WrittenItemResultInput>();
  if (Array.isArray(options?.writtenItemResults)) {
    for (const w of options.writtenItemResults) {
      if (typeof w?.index === 'number') writtenByIndex.set(w.index, w);
    }
  }

  for (let i = 0; i < totalItems; i++) {
    const q: AnswerKeyQuestionLike = questions[i] || {};
    const mode: 'mc' | 'written' =
      modes[i] === 'written' || q.mode === 'written' ? 'written' : 'mc';
    const itemNum = i + 1;
    const section = resolveSectionForItem(sections, itemNum);
    const domain = q.domain || q.category || '';
    const rawTopic = q.topic || q.competency || section?.topic || fallbackTopic;
    const topicName = domain
      ? String(domain).trim()
      : cleanTopicLabel(rawTopic, fallbackTopic);
    const category: SubskillBreakdownItem['category'] = domain
      ? 'domain'
      : q.topic || q.competency
      ? 'topic'
      : section
      ? 'section'
      : 'competency';

    const difficulty = normalizeDifficulty(q.difficulty);
    const prompt = String(q.prompt || q.question || `Item ${itemNum}`);
    const competencyCode = String(q.competencyCode || '');

    let studentAns = '';
    let correctAns = '';
    let isCorrect: boolean | null = null;
    let pointsEarned = 0;
    let pointsMax = 1;
    let matchType: string | undefined;
    let remediationNote: string | undefined;

    if (mode === 'written') {
      const wiMeta = writtenItems.find((w) => w?.index === i);
      const wiRes = writtenByIndex.get(i);
      pointsMax = Math.max(1, Number(wiRes?.max ?? wiMeta?.max ?? 1));
      if (wiRes) {
        pointsEarned = Math.max(0, Math.min(pointsMax, Number(wiRes.score) || 0));
        isCorrect = pointsEarned >= pointsMax * 0.5;
        studentAns = `${pointsEarned}/${pointsMax} pts`;
        matchType = wiRes.matchType;
        remediationNote = wiRes.teacherRemediationNote;
      } else {
        studentAns = 'Pending';
        isCorrect = null;
      }
      correctAns = String(q.correctAnswer || 'Rubric');
    } else {
      studentAns = String(studentAnswers[i] || '').trim().toUpperCase().slice(0, 1);
      correctAns = String(keyLetters[i] || q.correctAnswer || q.answer || '').trim().toUpperCase().slice(0, 1);
      isCorrect = Boolean(studentAns && correctAns && studentAns === correctAns);
      pointsEarned = isCorrect ? 1 : 0;
      pointsMax = 1;
    }

    itemMatrix.push({
      itemNumber: itemNum,
      prompt,
      topic: topicName,
      competencyCode,
      difficulty,
      mode,
      studentAnswer: studentAns || '—',
      correctAnswer: correctAns || '—',
      isCorrect,
      pointsEarned,
      pointsMax,
      matchType,
      remediationNote,
    });

    if (mode === 'written' && isCorrect === null) {
      continue;
    }

    const tBucket = topicMap.get(topicName) || {
      category,
      earned: 0,
      possible: 0,
      correct: 0,
      total: 0,
    };
    tBucket.earned += pointsEarned;
    tBucket.possible += pointsMax;
    tBucket.total += 1;
    if (isCorrect) tBucket.correct += 1;
    topicMap.set(topicName, tBucket);

    const dBucket = diffMap.get(difficulty) || { earned: 0, possible: 0 };
    dBucket.earned += pointsEarned;
    dBucket.possible += pointsMax;
    diffMap.set(difficulty, dBucket);

    if (section?.topic || section?.title) {
      const secLabel = section.passageTitle
        ? `${section.partNumber ? `Selection ${section.partNumber}: ` : ''}${section.passageTitle}`
        : cleanTopicLabel(section.topic || section.title);
      const sBucket = sectionMap.get(secLabel) || { earned: 0, possible: 0, correct: 0, total: 0 };
      sBucket.earned += pointsEarned;
      sBucket.possible += pointsMax;
      sBucket.total += 1;
      if (isCorrect) sBucket.correct += 1;
      sectionMap.set(secLabel, sBucket);
    }
  }

  const subskills: SubskillBreakdownItem[] = Array.from(topicMap.entries()).map(([name, b]) => {
    const score = b.possible > 0 ? Math.round((b.earned / b.possible) * 100) : 0;
    return {
      name,
      category: b.category,
      correct: b.correct,
      total: b.total,
      score,
      status: statusFromScore(score, subject),
      tier: strengthTierOf(score),
    };
  });

  const difficultyOrder: Array<'Easy' | 'Average' | 'Hard'> = ['Easy', 'Average', 'Hard'];
  const difficultyBreakdown: DifficultyBreakdownItem[] = difficultyOrder
    .filter((d) => diffMap.has(d))
    .map((d) => {
      const b = diffMap.get(d)!;
      const score = b.possible > 0 ? Math.round((b.earned / b.possible) * 100) : 0;
      return {
        difficulty: d,
        correct: b.earned,
        total: b.possible,
        score,
      };
    });

  const selectionBreakdown: SubskillBreakdownItem[] =
    sectionMap.size > 1
      ? Array.from(sectionMap.entries()).map(([name, b]) => {
          const score = b.possible > 0 ? Math.round((b.earned / b.possible) * 100) : 0;
          return {
            name,
            category: 'section',
            correct: b.correct,
            total: b.total,
            score,
            status: statusFromScore(score, subject),
            tier: strengthTierOf(score),
          };
        })
      : [];

  return { subskills, difficultyBreakdown, selectionBreakdown, itemMatrix };
}

/**
 * Computes Phil-IRI domain subskills (Literal, Inferential, Vocabulary, Critical)
 * from a comprehension question list and either choice indices or boolean answers.
 */
export function computeComprehensionDomainSubskills(
  questions: Array<{ id?: number | string; category?: string; domain?: string; correctIndex?: number }>,
  answers: Record<string | number, unknown> | Array<unknown> | null | undefined,
  subject: string = 'Reading'
): SubskillBreakdownItem[] {
  if (!Array.isArray(questions) || questions.length === 0 || !answers) return [];

  const buckets = new Map<string, { correct: number; total: number }>();

  questions.forEach((q, idx) => {
    const domain = String(q?.category || q?.domain || 'Literal').trim();
    const rawAns = Array.isArray(answers)
      ? answers[idx]
      : (answers as Record<string | number, unknown>)[idx] ??
        (answers as Record<string | number, unknown>)[q.id ?? idx + 1] ??
        (answers as Record<string | number, unknown>)[String(q.id ?? idx + 1)];

    let isCorrect = false;
    if (typeof rawAns === 'boolean') {
      isCorrect = rawAns;
    } else if (typeof rawAns === 'number' && typeof q?.correctIndex === 'number') {
      isCorrect = rawAns === q.correctIndex;
    } else if (typeof rawAns === 'string' && rawAns.trim() !== '') {
      isCorrect = rawAns.toLowerCase() === 'true';
    }

    const entry = buckets.get(domain) || { correct: 0, total: 0 };
    entry.total += 1;
    if (isCorrect) entry.correct += 1;
    buckets.set(domain, entry);
  });

  return Array.from(buckets.entries()).map(([name, b]) => {
    const score = b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0;
    return {
      name,
      category: 'domain',
      correct: b.correct,
      total: b.total,
      score,
      status: statusFromScore(score, subject),
      tier: strengthTierOf(score),
    };
  });
}

function getDominantMiscue(breakdown: Record<string, unknown> | null | undefined): {
  label: string | null;
  counts: Record<string, number>;
} {
  if (!breakdown || typeof breakdown !== 'object') {
    return { label: null, counts: {} };
  }
  const labels: Array<[string, string]> = [
    ['mispronunciations', 'Mispronunciations'],
    ['substitutions', 'Substitutions'],
    ['omissions', 'Omissions'],
    ['insertions', 'Insertions'],
    ['repetitions', 'Repetitions'],
    ['reversals', 'Reversals'],
  ];
  const counts: Record<string, number> = {};
  let topLabel: string | null = null;
  let topCount = 0;

  for (const [key, display] of labels) {
    const val = Number(breakdown[key] || 0);
    counts[display] = val;
    if (val > topCount) {
      topCount = val;
      topLabel = display;
    }
  }
  return { label: topCount > 0 ? topLabel : null, counts };
}

/**
 * Produces a complete per-assessment diagnostic breakdown for OMR, COMPREHENSION,
 * and READING_FLUENCY evaluations.
 */
export function analyzeIndividualAssessment(
  assessment: AssessmentLike,
  answerKey?: AnswerKeyLike | null
): IndividualAssessmentAnalysis {
  const subject = assessment?.subject || (assessment?.type === 'OMR' ? 'General' : 'Reading');
  let topicBreakdown: SubskillBreakdownItem[] = [];
  let difficultyBreakdown: DifficultyBreakdownItem[] = [];
  let selectionBreakdown: SubskillBreakdownItem[] = [];
  let itemMatrix: ItemDiagnosticEntry[] = [];
  let readingInsights: IndividualAssessmentAnalysis['readingInsights'] = null;

  const studentAnswers: Array<string | null | undefined> =
    Array.isArray(assessment?.studentAnswers) && assessment.studentAnswers.length > 0
      ? assessment.studentAnswers
      : Array.isArray(assessment?.detectedAnswers)
      ? assessment.detectedAnswers
      : [];

  if (answerKey && studentAnswers.length > 0) {
    const diag = computeAnswerKeyDiagnostics(answerKey, studentAnswers, {
      fallbackSubject: subject,
      fallbackCompetency: assessment?.competency || assessment?.title,
      writtenItemResults: Array.isArray(assessment?.writtenItemResults)
        ? assessment.writtenItemResults
        : undefined,
    });
    topicBreakdown = diag.subskills;
    difficultyBreakdown = diag.difficultyBreakdown;
    selectionBreakdown = diag.selectionBreakdown;
    itemMatrix = diag.itemMatrix;
  }

  if (assessment?.type === 'READING_FLUENCY') {
    const acc = typeof assessment.accuracy === 'number' ? assessment.accuracy : Number(assessment.score ?? 0);
    const wpm = typeof assessment.wpm === 'number' ? assessment.wpm : null;
    const hesitations = typeof assessment.hesitations === 'number' ? assessment.hesitations : null;
    const longestPause = typeof assessment.longestPause === 'number' ? assessment.longestPause : null;
    const stutterCount = typeof assessment.stutterCount === 'number' ? assessment.stutterCount : null;
    const { label: dominantMiscue, counts: miscueCounts } = getDominantMiscue(assessment.miscueBreakdown);

    const sampleErrors: Array<{ type: string; expected: string; spoken: string }> = [];
    if (Array.isArray(assessment.miscueItems)) {
      for (const item of assessment.miscueItems) {
        if (item?.type && item.type !== 'match' && item.expected) {
          sampleErrors.push({
            type: item.type,
            expected: String(item.expected),
            spoken: item.spoken ? String(item.spoken) : '(omitted)',
          });
          if (sampleErrors.length >= 8) break;
        }
      }
    }

    readingInsights = {
      dominantMiscue,
      miscueCounts,
      sampleErrors,
      hesitations,
      longestPause,
      stutterCount,
      wpm,
      accuracy: acc,
    };

    const wordsAttempted = assessment.wordsAttempted || 100;
    const miscueTotal = assessment.miscueTotal || 0;
    const pillars: SubskillBreakdownItem[] = [
      {
        name: 'Oral Word Accuracy',
        category: 'fluency',
        correct: Math.max(0, wordsAttempted - miscueTotal),
        total: wordsAttempted,
        score: Math.round(acc),
        status: acc >= 97 ? 'Independent' : acc >= 90 ? 'Instructional' : 'Frustration',
        tier: acc >= 97 ? 'Strong' : acc >= 90 ? 'Developing' : 'Weak',
      },
    ];

    if (wpm != null) {
      const wpmPct = Math.min(100, Math.round((wpm / 120) * 100));
      pillars.push({
        name: `Reading Rate (${wpm} WPM)`,
        category: 'fluency',
        correct: wpm,
        total: 120,
        score: wpmPct,
        status: wpm >= 110 ? 'Proficient' : wpm >= 80 ? 'Developing' : 'Beginning',
        tier: wpm >= 110 ? 'Strong' : wpm >= 80 ? 'Developing' : 'Weak',
      });
    }

    if (hesitations != null || longestPause != null) {
      const pausePenalty = Math.min(80, (hesitations || 0) * 6 + ((longestPause || 0) >= 2.5 ? 20 : 0));
      const smoothScore = Math.max(20, 100 - pausePenalty);
      pillars.push({
        name: 'Fluency Pacing & Smoothness',
        category: 'fluency',
        correct: smoothScore,
        total: 100,
        score: smoothScore,
        status: statusFromScore(smoothScore, 'Math'),
        tier: strengthTierOf(smoothScore),
      });
    }

    const compObj = assessment.comprehension;
    if (compObj && Array.isArray(compObj.questions) && compObj.answers) {
      const compDomains = computeComprehensionDomainSubskills(
        compObj.questions,
        compObj.answers,
        subject
      );
      pillars.push(...compDomains);
    } else if (typeof assessment.comprehensionScore === 'number' || typeof compObj?.score === 'number') {
      const cScore = Math.round(Number(assessment.comprehensionScore ?? compObj?.score ?? 0));
      pillars.push({
        name: 'Passage Comprehension',
        category: 'domain',
        correct: Number(compObj?.correctAnswers ?? cScore),
        total: Number(compObj?.totalQuestions ?? 100),
        score: cScore,
        status: statusFromScore(cScore, 'Reading'),
        tier: strengthTierOf(cScore),
      });
    }

    topicBreakdown = pillars;
  }

  if (topicBreakdown.length === 0 && Array.isArray(assessment?.subskills) && assessment.subskills.length > 0) {
    topicBreakdown = assessment.subskills
      .filter((s) => Boolean(s?.name))
      .map((s) => {
        const sc = Math.round(Number(s.score ?? 0));
        return {
          name: String(s.name),
          category: (s.category as SubskillBreakdownItem['category']) || 'domain',
          correct: Number(s.correct ?? 0),
          total: Number(s.total ?? 0),
          score: sc,
          status: s.status || statusFromScore(sc, subject),
          tier: strengthTierOf(sc),
        };
      });
  }

  if (topicBreakdown.length === 0 && typeof assessment?.score === 'number') {
    const sc = Math.round(assessment.score);
    const label = cleanTopicLabel(
      assessment.competency || (Array.isArray(assessment.topics) && assessment.topics[0]) || assessment.title,
      normalizeSubjectDisplay(subject)
    );
    topicBreakdown = [
      {
        name: label,
        category: 'competency',
        correct: Number(assessment.scoredItems ?? 0),
        total: Number(assessment.totalItems ?? 0),
        score: sc,
        status: assessment.masteryLevel || statusFromScore(sc, subject),
        tier: strengthTierOf(sc),
      },
    ];
  }

  const strengths = topicBreakdown
    .filter((t) => t.tier === 'Strong')
    .sort((a, b) => b.score - a.score);
  const developing = topicBreakdown
    .filter((t) => t.tier === 'Developing')
    .sort((a, b) => b.score - a.score);
  const weaknesses = topicBreakdown
    .filter((t) => t.tier === 'Weak')
    .sort((a, b) => a.score - b.score);

  const summaryParts: string[] = [];
  if (strengths.length > 0) {
    summaryParts.push(
      `Strong in ${strengths
        .slice(0, 2)
        .map((s) => `${s.name} (${s.score}%)`)
        .join(', ')}.`
    );
  }
  if (weaknesses.length > 0) {
    summaryParts.push(
      `Needs remediation in ${weaknesses
        .slice(0, 2)
        .map((w) => `${w.name} (${w.score}%)`)
        .join(', ')}.`
    );
  } else if (developing.length > 0) {
    summaryParts.push(
      `Developing in ${developing
        .slice(0, 2)
        .map((d) => `${d.name} (${d.score}%)`)
        .join(', ')}.`
    );
  }
  if (readingInsights?.dominantMiscue) {
    summaryParts.push(`Primary oral miscue pattern: ${readingInsights.dominantMiscue}.`);
  }

  return {
    strengths,
    developing,
    weaknesses,
    topicBreakdown,
    difficultyBreakdown,
    selectionBreakdown,
    itemMatrix,
    readingInsights,
    summaryText:
      summaryParts.join(' ') ||
      `Scored ${assessment?.score ?? 0}% overall (${assessment?.masteryLevel || 'Assessed'}).`,
  };
}

function fmtShortDate(d: Date | string | null | undefined): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function isLegacyIdenticalFourDomains(subskills?: StoredSubskillLike[] | null): boolean {
  if (!Array.isArray(subskills) || subskills.length !== 4) return false;
  const names = new Set(subskills.map((s) => s?.name));
  const expected = ['Literal', 'Inferential', 'Vocabulary', 'Critical'];
  if (!expected.every((n) => names.has(n))) return false;
  const hasRealCounts = subskills.some((s) => typeof s?.total === 'number' && s.total > 0);
  if (hasRealCounts) return false;
  const scores = new Set(subskills.map((s) => Number(s?.score)));
  return scores.size === 1;
}

/**
 * Builds an overall longitudinal growth & strengths/weaknesses profile for one
 * learner across all scoped assessments, Reading Fluency/Phil-IRI records, and interventions.
 */
export function buildStudentGrowthProfile(input: {
  learnerRecord: LearnerRecordLike | null | undefined;
  assessments: AssessmentLike[];
  interventions: InterventionLike[];
  answerKeysById?: Record<string, AnswerKeyLike>;
  subjectScope?: string;
}): StudentGrowthProfile {
  const {
    learnerRecord,
    assessments = [],
    interventions = [],
    answerKeysById = {},
    subjectScope = 'All',
  } = input;

  const sortedAssessments = [...assessments].sort((a, b) => {
    const ta = new Date(a?.date || a?.createdAt || 0).getTime();
    const tb = new Date(b?.date || b?.createdAt || 0).getTime();
    return ta - tb;
  });

  const timeline: GrowthTimelinePoint[] = [];
  for (const a of sortedAssessments) {
    if (typeof a?.score !== 'number') continue;
    const cat = resolveAssessmentCategory(a);
    const subj = normalizeSubjectDisplay(a.subject || (a.type === 'OMR' ? 'General' : 'Reading'));
    const rawDate = a.date || a.createdAt || new Date().toISOString();
    timeline.push({
      id: String(a._id || a.id || ''),
      date: new Date(rawDate).toISOString(),
      shortDate: fmtShortDate(rawDate),
      label: a.title || a.passageTitle || a.type || 'Assessment',
      kind: 'assessment',
      category: a.type === 'READING_FLUENCY' ? 'oral-reading' : a.type === 'COMPREHENSION' ? 'comprehension' : cat,
      subject: subj,
      score: Math.round(a.score),
      rawDisplay: `${Math.round(a.score)}%`,
      accuracy: typeof a.accuracy === 'number' ? Math.round(a.accuracy) : null,
      wpm: typeof a.wpm === 'number' ? Math.round(a.wpm) : null,
      masteryLevel: a.combinedLevel || a.masteryLevel || statusFromScore(a.score, a.subject),
    });
  }

  const gradedInvs = [...interventions]
    .filter((i) => i?.gradeScore !== null && i?.gradeScore !== undefined && i?.gradeScore !== '' && !Number.isNaN(Number(i.gradeScore)))
    .sort((a, b) => {
      const ta = new Date(a?.gradedAt || a?.submittedAt || a?.assignedDate || 0).getTime();
      const tb = new Date(b?.gradedAt || b?.submittedAt || b?.assignedDate || 0).getTime();
      return ta - tb;
    });

  for (const inv of gradedInvs) {
    const maxPts = Math.max(1, Number(inv.maxPoints || 100));
    const pct = Math.min(100, Math.max(0, Math.round((Number(inv.gradeScore) / maxPts) * 100)));
    const rawDate = inv.gradedAt || inv.submittedAt || inv.assignedDate || new Date().toISOString();
    timeline.push({
      id: String(inv._id || inv.id || ''),
      date: new Date(rawDate).toISOString(),
      shortDate: fmtShortDate(rawDate),
      label: inv.title || 'ARAL Task',
      kind: 'intervention',
      category: 'intervention',
      subject: normalizeSubjectDisplay(inv.subject || inv.category),
      score: pct,
      rawDisplay: `${inv.gradeScore}/${maxPts} pts`,
      accuracy: null,
      wpm: null,
      masteryLevel: statusFromScore(pct, inv.subject || inv.category),
    });
  }

  timeline.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const preDocs = sortedAssessments.filter(
    (a) => typeof a?.score === 'number' && resolveAssessmentCategory(a) === 'pre-test'
  );
  const postDocs = sortedAssessments.filter(
    (a) => typeof a?.score === 'number' && resolveAssessmentCategory(a) === 'post-test'
  );

  const baselineDoc = preDocs.length > 0 ? preDocs[0] : null;
  const postDoc = postDocs.length > 0 ? postDocs[postDocs.length - 1] : null;
  const baselineScore = baselineDoc && typeof baselineDoc.score === 'number' ? Math.round(baselineDoc.score) : null;
  const postTestScore = postDoc && typeof postDoc.score === 'number' ? Math.round(postDoc.score) : null;
  const prePostDelta =
    baselineScore != null && postTestScore != null ? postTestScore - baselineScore : null;
  const prePostStatus: StudentGrowthProfile['overview']['prePostStatus'] =
    prePostDelta != null
      ? prePostDelta > 0
        ? 'improved'
        : prePostDelta < 0
        ? 'declined'
        : 'maintained'
      : baselineScore != null
      ? 'pending_post'
      : 'no_data';

  const scoredAssessments = sortedAssessments.filter(
    (a): a is AssessmentLike & { score: number } => typeof a?.score === 'number'
  );
  const firstScore = scoredAssessments.length > 0 ? Math.round(scoredAssessments[0].score) : null;
  const latestScore =
    scoredAssessments.length > 0
      ? Math.round(scoredAssessments[scoredAssessments.length - 1].score)
      : null;
  const firstToLatestDelta =
    scoredAssessments.length >= 2 && firstScore != null && latestScore != null
      ? latestScore - firstScore
      : null;

  const overallAvgScore =
    scoredAssessments.length > 0
      ? Math.round(
          scoredAssessments.reduce((sum, a) => sum + Number(a.score || 0), 0) /
            scoredAssessments.length
        )
      : null;

  const effectiveDelta = prePostDelta ?? firstToLatestDelta;
  const trend: StudentGrowthProfile['overview']['trend'] =
    effectiveDelta == null
      ? 'insufficient_data'
      : effectiveDelta >= 3
      ? 'improving'
      : effectiveDelta <= -3
      ? 'declining'
      : 'steady';

  const totalInterventions = interventions.length;
  const completedInterventions = interventions.filter(
    (i) =>
      i?.status === 'Completed' ||
      i?.status === 'Reviewed' ||
      (i?.gradeScore !== null && i?.gradeScore !== undefined && i?.gradeScore !== '')
  ).length;
  const avgInterventionPct =
    gradedInvs.length > 0
      ? Math.round(
          gradedInvs.reduce((sum, i) => {
            const maxPts = Math.max(1, Number(i.maxPoints || 100));
            return sum + (Number(i.gradeScore) / maxPts) * 100;
          }, 0) / gradedInvs.length
        )
      : null;
  const interventionCompletionPct =
    totalInterventions > 0 ? Math.round((completedInterventions / totalInterventions) * 100) : 0;

  const allFluencyDocs = sortedAssessments.filter((a) => a?.type === 'READING_FLUENCY');
  const fluencyDocs = filterPreferredPhilIriDocs(allFluencyDocs);
  const oralFirst = fluencyDocs[0];
  const oralLatest = fluencyDocs[fluencyDocs.length - 1];
  const oralAccuracyFirst =
    typeof oralFirst?.accuracy === 'number'
      ? Math.round(oralFirst.accuracy)
      : typeof oralFirst?.score === 'number'
      ? Math.round(oralFirst.score)
      : null;
  const oralAccuracyLatest =
    typeof oralLatest?.accuracy === 'number'
      ? Math.round(oralLatest.accuracy)
      : typeof oralLatest?.score === 'number'
      ? Math.round(oralLatest.score)
      : null;
  const oralAccuracyDelta =
    fluencyDocs.length >= 2 && oralAccuracyFirst != null && oralAccuracyLatest != null
      ? oralAccuracyLatest - oralAccuracyFirst
      : null;

  const wpmDocs = fluencyDocs.filter(
    (a): a is AssessmentLike & { wpm: number } => typeof a?.wpm === 'number'
  );
  const wpmFirst = wpmDocs.length > 0 ? Math.round(wpmDocs[0].wpm) : null;
  const wpmLatest = wpmDocs.length > 0 ? Math.round(wpmDocs[wpmDocs.length - 1].wpm) : null;
  const wpmDelta = wpmDocs.length >= 2 && wpmFirst != null && wpmLatest != null ? wpmLatest - wpmFirst : null;

  const rawCompDocs = sortedAssessments.filter(
    (a): a is AssessmentLike & { score: number } =>
      a?.type === 'COMPREHENSION' && typeof a?.score === 'number'
  );
  const standaloneCompDocs = filterPreferredPhilIriDocs(rawCompDocs);
  const standalonePoints = standaloneCompDocs.map((a) => ({
    dateMs: new Date(a?.date || a?.createdAt || 0).getTime(),
    score: Math.round(a.score),
  }));
  const embeddedCompPoints = fluencyDocs
    .map((f) => {
      const raw = f?.comprehensionScore ?? f?.comprehension?.score;
      const num = raw != null && !Number.isNaN(Number(raw)) ? Number(raw) : null;
      if (num == null) return null;
      return {
        dateMs: new Date(f?.date || f?.createdAt || 0).getTime(),
        score: Math.round(num),
      };
    })
    .filter((pt): pt is { dateMs: number; score: number } => pt !== null);

  const mergedCompPoints =
    standalonePoints.length === 0
      ? embeddedCompPoints
      : [
          ...standalonePoints,
          ...embeddedCompPoints.filter(
            (e) =>
              !standalonePoints.some(
                (s) => s.score === e.score && Math.abs(s.dateMs - e.dateMs) <= 60_000
              )
          ),
        ].sort((a, b) => a.dateMs - b.dateMs);

  const compFirst = mergedCompPoints.length > 0 ? mergedCompPoints[0].score : null;
  const compLatest =
    mergedCompPoints.length > 0 ? mergedCompPoints[mergedCompPoints.length - 1].score : null;
  const compDelta =
    mergedCompPoints.length >= 2 && compFirst != null && compLatest != null
      ? compLatest - compFirst
      : null;

  const topicAgg = new Map<
    string,
    {
      category: string;
      subject: string;
      scores: number[];
      correct: number;
      total: number;
    }
  >();
  const diffAgg = new Map<'Easy' | 'Average' | 'Hard', { earned: number; possible: number }>();
  const compDomainAgg = new Map<
    string,
    { scores: number[]; correct: number; total: number }
  >();
  const miscueTotals: Record<string, number> = {
    Mispronunciations: 0,
    Substitutions: 0,
    Omissions: 0,
    Insertions: 0,
    Repetitions: 0,
    Reversals: 0,
  };
  let hesitationSum = 0;
  let hesitationCount = 0;
  let maxLongestPause: number | null = null;
  let totalStutters = 0;
  const missedWordsSet = new Set<string>();
  const sampleMissedWords: Array<{ type: string; expected: string; spoken: string }> = [];

  for (const a of sortedAssessments) {
    const keyDoc = a?.answerKeyRef ? answerKeysById[String(a.answerKeyRef)] : undefined;
    const analysis = analyzeIndividualAssessment(a, keyDoc);
    const subj = normalizeSubjectDisplay(a?.subject || (a?.type === 'OMR' ? 'General' : 'Reading'));

    const skipLegacyFakeSubskills =
      !keyDoc &&
      a?.type === 'COMPREHENSION' &&
      isLegacyIdenticalFourDomains(a?.subskills);

    const itemsForAgg = skipLegacyFakeSubskills
      ? [
          {
            name: cleanTopicLabel(a?.passageTitle || a?.title, 'Reading Comprehension'),
            category: 'competency' as const,
            correct: Number(a?.scoredItems ?? 0),
            total: Number(a?.totalItems ?? 0),
            score: Math.round(Number(a?.score ?? 0)),
          },
        ]
      : analysis.topicBreakdown;

    for (const item of itemsForAgg) {
      const key = `${subj}::${item.name}`;
      const bucket = topicAgg.get(key) || {
        category: item.category,
        subject: subj,
        scores: [],
        correct: 0,
        total: 0,
      };
      bucket.scores.push(item.score);
      bucket.correct += item.correct || 0;
      bucket.total += item.total || 0;
      topicAgg.set(key, bucket);

      if (item.category === 'domain' && ['Literal', 'Inferential', 'Vocabulary', 'Critical'].includes(item.name)) {
        const cBucket = compDomainAgg.get(item.name) || { scores: [], correct: 0, total: 0 };
        cBucket.scores.push(item.score);
        cBucket.correct += item.correct || 0;
        cBucket.total += item.total || 0;
        compDomainAgg.set(item.name, cBucket);
      }
    }

    for (const d of analysis.difficultyBreakdown) {
      const db = diffAgg.get(d.difficulty) || { earned: 0, possible: 0 };
      db.earned += d.correct;
      db.possible += d.total;
      diffAgg.set(d.difficulty, db);
    }

    if (analysis.readingInsights) {
      const ri = analysis.readingInsights;
      for (const [mKey, mVal] of Object.entries(ri.miscueCounts)) {
        miscueTotals[mKey] = (miscueTotals[mKey] || 0) + (mVal || 0);
      }
      if (ri.hesitations != null) {
        hesitationSum += ri.hesitations;
        hesitationCount++;
      }
      if (ri.longestPause != null) {
        maxLongestPause = maxLongestPause == null ? ri.longestPause : Math.max(maxLongestPause, ri.longestPause);
      }
      if (ri.stutterCount != null) totalStutters += ri.stutterCount;
      for (const err of ri.sampleErrors) {
        const sig = `${err.type}:${err.expected.toLowerCase()}`;
        if (!missedWordsSet.has(sig) && sampleMissedWords.length < 10) {
          missedWordsSet.add(sig);
          sampleMissedWords.push(err);
        }
      }
    }
  }

  for (const inv of gradedInvs) {
    const label = cleanTopicLabel(inv.weakness || inv.title, '');
    if (!label) continue;
    const maxPts = Math.max(1, Number(inv.maxPoints || 100));
    const pct = Math.min(100, Math.max(0, Math.round((Number(inv.gradeScore) / maxPts) * 100)));
    const subj = normalizeSubjectDisplay(inv.subject || inv.category);
    const key = `${subj}::${label}`;
    const bucket = topicAgg.get(key) || {
      category: 'intervention',
      subject: subj,
      scores: [],
      correct: 0,
      total: 0,
    };
    bucket.scores.push(pct);
    bucket.correct += Number(inv.gradeScore);
    bucket.total += maxPts;
    topicAgg.set(key, bucket);
  }

  const allTopicMetrics: AggregatedTopicMetric[] = Array.from(topicAgg.entries())
    .map(([compoundKey, b]) => {
      const name = compoundKey.split('::').slice(1).join('::');
      const avg =
        b.total > 0 && b.category !== 'fluency' && b.category !== 'intervention'
          ? Math.round((b.correct / b.total) * 100)
          : Math.round(b.scores.reduce((s, v) => s + v, 0) / b.scores.length);
      const firstSc = b.scores[0];
      const latestSc = b.scores[b.scores.length - 1];
      return {
        name,
        category: b.category,
        subject: b.subject,
        score: avg,
        correct: b.correct,
        total: b.total,
        attempts: b.scores.length,
        firstScore: firstSc,
        latestScore: latestSc,
        trendDelta: b.scores.length >= 2 ? latestSc - firstSc : null,
        tier: strengthTierOf(avg),
        status: statusFromScore(avg, b.subject),
      };
    })
    .sort((a, b) => a.score - b.score);

  const strengths = allTopicMetrics.filter((m) => m.tier === 'Strong').sort((a, b) => b.score - a.score);
  const developing = allTopicMetrics.filter((m) => m.tier === 'Developing').sort((a, b) => b.score - a.score);
  const weaknesses = allTopicMetrics.filter((m) => m.tier === 'Weak').sort((a, b) => a.score - b.score);

  const difficultyOrder: Array<'Easy' | 'Average' | 'Hard'> = ['Easy', 'Average', 'Hard'];
  const difficultySummary: DifficultyBreakdownItem[] = difficultyOrder
    .filter((d) => diffAgg.has(d))
    .map((d) => {
      const b = diffAgg.get(d)!;
      return {
        difficulty: d,
        correct: b.earned,
        total: b.possible,
        score: b.possible > 0 ? Math.round((b.earned / b.possible) * 100) : 0,
      };
    });

  const comprehensionDomains: AggregatedTopicMetric[] = ['Literal', 'Inferential', 'Vocabulary', 'Critical']
    .filter((d) => compDomainAgg.has(d))
    .map((d) => {
      const b = compDomainAgg.get(d)!;
      const avg =
        b.total > 0
          ? Math.round((b.correct / b.total) * 100)
          : Math.round(b.scores.reduce((s, v) => s + v, 0) / b.scores.length);
      return {
        name: d,
        category: 'domain',
        subject: 'Reading',
        score: avg,
        correct: b.correct,
        total: b.total,
        attempts: b.scores.length,
        firstScore: b.scores[0],
        latestScore: b.scores[b.scores.length - 1],
        trendDelta: b.scores.length >= 2 ? b.scores[b.scores.length - 1] - b.scores[0] : null,
        tier: strengthTierOf(avg),
        status: statusFromScore(avg, 'Reading'),
      };
    });

  let dominantMiscue: string | null = null;
  let maxMiscueVal = 0;
  for (const [label, count] of Object.entries(miscueTotals)) {
    if (count > maxMiscueVal) {
      maxMiscueVal = count;
      dominantMiscue = label;
    }
  }

  const subjectLabel = subjectScope === 'All' ? 'overall' : subjectScope;
  let headline = 'Awaiting enough evaluations to establish a growth trend.';
  if (prePostDelta != null) {
    headline =
      prePostDelta > 0
        ? `Demonstrating positive recovery (+${prePostDelta}% from Pre-Test to Post-Test).`
        : prePostDelta < 0
        ? `Performance declined (${prePostDelta}% from Pre-Test to Post-Test); requires closer support.`
        : `Performance held steady (${baselineScore}% Pre-Test to ${postTestScore}% Post-Test).`;
  } else if (firstToLatestDelta != null) {
    headline =
      firstToLatestDelta > 0
        ? `Trending upward (+${firstToLatestDelta}% across ${scoredAssessments.length} ${subjectLabel} evaluations).`
        : firstToLatestDelta < 0
        ? `Trending downward (${firstToLatestDelta}% across ${scoredAssessments.length} ${subjectLabel} evaluations).`
        : `Consistent performance (${latestScore}% across ${scoredAssessments.length} ${subjectLabel} evaluations).`;
  } else if (latestScore != null) {
    headline = `Baseline ${subjectLabel} score recorded at ${latestScore}%; awaiting follow-up evaluations to measure growth.`;
  }

  const growthParts: string[] = [];
  if (prePostDelta != null) {
    growthParts.push(`Pre-Test ${baselineScore}% → Post-Test ${postTestScore}% (${prePostDelta >= 0 ? `+${prePostDelta}` : prePostDelta}%).`);
  } else if (firstToLatestDelta != null) {
    growthParts.push(`First assessment ${firstScore}% → Latest ${latestScore}% (${firstToLatestDelta >= 0 ? `+${firstToLatestDelta}` : firstToLatestDelta}%).`);
  }
  if (oralAccuracyDelta != null) {
    growthParts.push(`Oral accuracy shifted ${oralAccuracyFirst}% → ${oralAccuracyLatest}% (${oralAccuracyDelta >= 0 ? `+${oralAccuracyDelta}` : oralAccuracyDelta}%).`);
  }
  if (wpmDelta != null) {
    growthParts.push(`Reading fluency shifted ${wpmFirst} → ${wpmLatest} WPM.`);
  }
  if (totalInterventions > 0) {
    growthParts.push(
      `Completed ${completedInterventions}/${totalInterventions} assigned ARAL tasks${avgInterventionPct != null ? ` (${avgInterventionPct}% avg)` : ''}.`
    );
  }

  const strengthSummary =
    strengths.length > 0
      ? `Strongest in ${strengths
          .slice(0, 3)
          .map((s) => `${s.name} (${s.score}%)`)
          .join(', ')}.`
      : 'No competencies have reached the >= 75% mastery threshold yet.';

  const focusTargets = weaknesses.length > 0 ? weaknesses : developing;
  let focusSummary =
    focusTargets.length > 0
      ? `Priority gaps: ${focusTargets
          .slice(0, 3)
          .map((w) => `${w.name} (${w.score}%)`)
          .join(', ')}.`
      : 'All assessed topics are currently on track (>= 75%).';

  if (dominantMiscue) {
    focusSummary += ` Primary oral reading miscue pattern: ${dominantMiscue} (${maxMiscueVal}).`;
  }

  const isFilScope = subjectScope === 'Filipino';
  const langMetrics = isFilScope ? learnerRecord?.philIriFilipino : learnerRecord?.philIriEnglish;
  const gstScore = langMetrics?.gstScore ?? learnerRecord?.gstScore ?? null;
  const gstStatus = langMetrics?.gstStatus || learnerRecord?.gstStatus || 'Unassessed';
  const currentReadingLevel =
    langMetrics?.combinedLevel ||
    langMetrics?.readingLevel ||
    learnerRecord?.combinedReadingLevel ||
    learnerRecord?.readingLevel ||
    'Not Assessed';

  return {
    overview: {
      baselineScore,
      baselineDate: baselineDoc?.date ? new Date(baselineDoc.date).toISOString() : null,
      postTestScore,
      postTestDate: postDoc?.date ? new Date(postDoc.date).toISOString() : null,
      prePostDelta,
      prePostStatus,
      firstScore,
      latestScore,
      firstToLatestDelta,
      overallAvgScore,
      totalEvaluations: scoredAssessments.length,
      totalInterventions,
      completedInterventions,
      gradedInterventions: gradedInvs.length,
      avgInterventionPct,
      interventionCompletionPct,
      trend,
      readingGrowth: {
        gstScore,
        gstStatus,
        oralAccuracyFirst,
        oralAccuracyLatest,
        oralAccuracyDelta,
        wpmFirst,
        wpmLatest,
        wpmDelta,
        compFirst,
        compLatest,
        compDelta,
        currentReadingLevel,
      },
    },
    timeline,
    strengths,
    developing,
    weaknesses,
    allTopicMetrics,
    difficultySummary,
    readingDiagnostic: {
      hasData: fluencyDocs.length > 0 || comprehensionDomains.length > 0,
      comprehensionDomains,
      miscueTotals,
      dominantMiscue,
      avgHesitations: hesitationCount > 0 ? Math.round((hesitationSum / hesitationCount) * 10) / 10 : null,
      maxLongestPause,
      totalStutters,
      sampleMissedWords,
    },
    narrative: {
      headline,
      growthSummary: growthParts.join(' ') || 'Limited evaluation history available.',
      strengthSummary,
      focusSummary,
    },
  };
}
