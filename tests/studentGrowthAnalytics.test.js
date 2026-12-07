import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeAnswerKeyDiagnostics,
  computeComprehensionDomainSubskills,
  analyzeIndividualAssessment,
  buildStudentGrowthProfile,
  philIriComprehensionBand,
  philIriOralBand,
  philIriCombinedBand,
} from '../src/lib/studentGrowthAnalytics.ts';

describe('Student Growth & Per-Result Diagnostic Analytics Suite', () => {
  it('1. computeAnswerKeyDiagnostics groups MC and written items by topic, difficulty, and selection', () => {
    const keyDoc = {
      subject: 'Math',
      answers: ['A', 'B', 'C', 'D', 'A'],
      modes: ['mc', 'mc', 'mc', 'mc', 'written'],
      sections: [
        { partNumber: 'I', title: 'Part I: Fractions', topic: 'Fractions', startItem: 1, endItem: 2 },
        { partNumber: 'II', title: 'Part II: Linear Equations', topic: 'Linear Equations', startItem: 3, endItem: 5 },
      ],
      questions: [
        { number: 1, prompt: 'Add 1/2 + 1/2', topic: 'Fractions', difficulty: 'easy', correctAnswer: 'A', mode: 'mc' },
        { number: 2, prompt: 'Subtract 3/4 - 1/2', topic: 'Fractions', difficulty: 'mid', correctAnswer: 'B', mode: 'mc' },
        { number: 3, prompt: 'Solve x + 2 = 5', topic: 'Linear Equations', difficulty: 'easy', correctAnswer: 'C', mode: 'mc' },
        { number: 4, prompt: 'Solve 2x - 4 = 10', topic: 'Linear Equations', difficulty: 'hard', correctAnswer: 'D', mode: 'mc' },
        { number: 5, prompt: 'Word problem', topic: 'Linear Equations', difficulty: 'hard', correctAnswer: 'Rubric', mode: 'written' },
      ],
      writtenItems: [{ index: 4, prompt: 'Word problem', max: 2 }],
    };

    // Student gets both Fractions items wrong (0%), gets both Linear MC right + 2/2 written (100%)
    const diag = computeAnswerKeyDiagnostics(keyDoc, ['D', 'D', 'C', 'D', ''], {
      writtenItemResults: [{ index: 4, score: 2, max: 2, matchType: 'exact' }],
    });

    const frac = diag.subskills.find((s) => s.name === 'Fractions');
    const eq = diag.subskills.find((s) => s.name === 'Linear Equations');

    assert.equal(frac?.score, 0);
    assert.equal(frac?.tier, 'Weak');
    assert.equal(eq?.score, 100);
    assert.equal(eq?.tier, 'Strong');

    assert.equal(diag.difficultyBreakdown.length, 3);
    assert.equal(diag.selectionBreakdown.length, 2);
    assert.equal(diag.itemMatrix.length, 5);
    assert.equal(diag.itemMatrix[0].isCorrect, false);
    assert.equal(diag.itemMatrix[2].isCorrect, true);
    assert.equal(diag.itemMatrix[4].pointsEarned, 2);
  });

  it('2. computeComprehensionDomainSubskills scores Literal, Inferential, Vocabulary, Critical independently', () => {
    const questions = [
      { id: 1, category: 'Literal', correctIndex: 0 },
      { id: 2, category: 'Literal', correctIndex: 1 },
      { id: 3, category: 'Inferential', correctIndex: 2 },
      { id: 4, category: 'Inferential', correctIndex: 3 },
      { id: 5, category: 'Vocabulary', correctIndex: 0 },
      { id: 6, category: 'Critical', correctIndex: 1 },
    ];
    // Literal: 2/2 (100%), Inferential: 0/2 (0%), Vocabulary: 1/1 (100%), Critical: 0/1 (0%)
    const answers = { 0: 0, 1: 1, 2: 0, 3: 0, 4: 0, 5: 3 };
    const domains = computeComprehensionDomainSubskills(questions, answers, 'Reading');

    const map = Object.fromEntries(domains.map((d) => [d.name, d]));
    assert.equal(map.Literal.score, 100);
    assert.equal(map.Literal.tier, 'Strong');
    assert.equal(map.Inferential.score, 0);
    assert.equal(map.Inferential.tier, 'Weak');
    assert.equal(map.Vocabulary.score, 100);
    assert.equal(map.Critical.score, 0);
  });

  it('3. analyzeIndividualAssessment diagnoses Reading Fluency miscues, acoustic hesitations, and paired comprehension', () => {
    const fluencyDoc = {
      type: 'READING_FLUENCY',
      subject: 'Reading',
      title: 'Plant Intelligence',
      score: 86,
      accuracy: 86,
      wpm: 72,
      hesitations: 6,
      longestPause: 3.1,
      stutterCount: 1,
      wordsAttempted: 100,
      miscueTotal: 14,
      miscueBreakdown: {
        mispronunciations: 3,
        substitutions: 2,
        omissions: 8,
        insertions: 1,
        repetitions: 0,
        reversals: 0,
      },
      miscueItems: [
        { type: 'omission', expected: 'photosynthesis', spoken: null },
        { type: 'mispronunciation', expected: 'chlorophyll', spoken: 'klorofil' },
      ],
      comprehension: {
        score: 70,
        questions: [
          { id: 1, category: 'Literal', question: 'Q1' },
          { id: 2, category: 'Inferential', question: 'Q2' },
        ],
        answers: { 1: true, 2: false },
      },
    };

    const result = analyzeIndividualAssessment(fluencyDoc);
    assert.equal(result.readingInsights?.dominantMiscue, 'Omissions');
    assert.equal(result.readingInsights?.sampleErrors.length, 2);
    assert.ok(result.weaknesses.some((w) => w.name.includes('Reading Rate') || w.name === 'Inferential'));
    assert.ok(result.strengths.some((s) => s.name === 'Literal'));
  });

  it('4. buildStudentGrowthProfile builds chronological timeline, growth deltas, and avoids legacy fake 4-domain pollution', () => {
    const answerKeyId = 'key1';
    const answerKeysById = {
      [answerKeyId]: {
        _id: answerKeyId,
        subject: 'Reading',
        answers: ['A', 'B', 'C', 'D'],
        questions: [
          { number: 1, prompt: 'Q1', domain: 'Literal', difficulty: 'easy', correctAnswer: 'A' },
          { number: 2, prompt: 'Q2', domain: 'Literal', difficulty: 'easy', correctAnswer: 'B' },
          { number: 3, prompt: 'Q3', domain: 'Inferential', difficulty: 'hard', correctAnswer: 'C' },
          { number: 4, prompt: 'Q4', domain: 'Inferential', difficulty: 'hard', correctAnswer: 'D' },
        ],
      },
    };

    const assessments = [
      {
        _id: 'a1',
        type: 'OMR',
        subject: 'Reading',
        title: 'ARAL Diagnostic Pre-Test',
        assessmentCategory: 'pre-test',
        score: 50,
        answerKeyRef: answerKeyId,
        detectedAnswers: ['A', 'B', 'A', 'A'], // Literal 100%, Inferential 0%
        date: '2026-09-01T08:00:00Z',
      },
      {
        _id: 'a2',
        type: 'COMPREHENSION',
        subject: 'Reading',
        title: 'Legacy On-Screen Check',
        score: 60,
        // Legacy bug where all 4 domains had identical fake score & total=0
        subskills: [
          { name: 'Literal', status: 'Instructional', score: 60 },
          { name: 'Inferential', status: 'Instructional', score: 60 },
          { name: 'Vocabulary', status: 'Instructional', score: 60 },
          { name: 'Critical', status: 'Instructional', score: 60 },
        ],
        date: '2026-09-15T08:00:00Z',
      },
      {
        _id: 'a3',
        type: 'OMR',
        subject: 'Reading',
        title: 'ARAL Endline Post-Test',
        assessmentCategory: 'post-test',
        score: 75,
        answerKeyRef: answerKeyId,
        detectedAnswers: ['A', 'B', 'C', 'A'], // Literal 100%, Inferential 50%
        date: '2026-10-15T08:00:00Z',
      },
    ];

    const interventions = [
      {
        _id: 'inv1',
        title: 'Inference Practice Sheet',
        category: 'Reading',
        subject: 'Reading',
        weakness: 'Inferential',
        status: 'Completed',
        gradeScore: 16,
        maxPoints: 20,
        gradedAt: '2026-10-01T08:00:00Z',
      },
    ];

    const profile = buildStudentGrowthProfile({
      learnerRecord: { gstScore: 22, gstStatus: 'Needs Individualized Assessment', readingLevel: 'Instructional' },
      assessments,
      interventions,
      answerKeysById,
      subjectScope: 'Reading',
    });

    assert.equal(profile.overview.baselineScore, 50);
    assert.equal(profile.overview.postTestScore, 75);
    assert.equal(profile.overview.prePostDelta, 25);
    assert.equal(profile.overview.prePostStatus, 'improved');
    assert.equal(profile.overview.trend, 'improving');
    assert.equal(profile.overview.completedInterventions, 1);
    assert.equal(profile.overview.avgInterventionPct, 80);
    assert.equal(profile.timeline.length, 4); // 3 assessments + 1 graded intervention
    assert.equal(profile.timeline[2].kind, 'intervention');

    // Legacy identical 4 domains should NOT create fake Vocabulary/Critical entries
    assert.equal(profile.readingDiagnostic.comprehensionDomains.some((d) => d.name === 'Vocabulary'), false);
    const literalDomain = profile.readingDiagnostic.comprehensionDomains.find((d) => d.name === 'Literal');
    const inferentialDomain = profile.readingDiagnostic.comprehensionDomains.find((d) => d.name === 'Inferential');
    assert.equal(literalDomain?.score, 100);
    assert.equal(inferentialDomain?.score, 25); // 0/2 + 1/2 = 1/4 = 25%
    assert.equal(inferentialDomain?.trendDelta, 50); // 0% -> 50%
    assert.ok(profile.narrative.headline.includes('+25%'));
  });

  it('5. integrates matrix click-through, refactored LearnerProfileView, and comprehension subskill fix', () => {
    const root = process.cwd();
    const matrixSrc = fs.readFileSync(path.join(root, 'src/components/ClassRecordMatrix.tsx'), 'utf8');
    const teacherPageSrc = fs.readFileSync(path.join(root, 'src/app/dashboard/learners/[id]/page.tsx'), 'utf8');
    const coordPageSrc = fs.readFileSync(path.join(root, 'src/app/coordinator/learners/[id]/page.tsx'), 'utf8');
    const compPageSrc = fs.readFileSync(path.join(root, 'src/app/dashboard/comprehension/page.tsx'), 'utf8');
    const teacherApiSrc = fs.readFileSync(path.join(root, 'src/app/api/teacher/learners/[id]/route.ts'), 'utf8');
    const coordApiSrc = fs.readFileSync(path.join(root, 'src/app/api/coordinator/learners/[id]/route.ts'), 'utf8');

    assert.ok(matrixSrc.includes('handleLearnerClick'), 'ClassRecordMatrix must define handleLearnerClick');
    assert.ok(matrixSrc.includes('/dashboard/learners/') && matrixSrc.includes('/coordinator/learners/'), 'ClassRecordMatrix must support role-aware redirects');
    assert.ok(teacherPageSrc.includes('Back to e-Class Record Matrix'), 'Teacher learner profile must support returning to matrix');
    assert.ok(coordPageSrc.includes('Back to e-Class Record Matrix'), 'Coordinator learner profile must support returning to matrix');
    assert.ok(compPageSrc.includes('computeComprehensionDomainSubskills'), 'Comprehension 1-on-1 check must compute true domain subskills');
    assert.ok(teacherApiSrc.includes('buildEnrichedLearnerResponse'), 'Teacher learner API must use buildEnrichedLearnerResponse');
    assert.ok(coordApiSrc.includes('buildEnrichedLearnerResponse'), 'Coordinator learner API must use buildEnrichedLearnerResponse');
  });

  it('6. aligns Phil-IRI Stage 2 comprehension and combined bands cleanly on high-performing learners with lower OMR scores', () => {
    assert.equal(philIriComprehensionBand(94), 'Independent');
    assert.equal(philIriComprehensionBand(75), 'Instructional');
    assert.equal(philIriComprehensionBand(58), 'Frustration');
    assert.equal(philIriOralBand(100), 'Independent');
    assert.equal(philIriCombinedBand(100, 94), 'Independent');
    assert.equal(philIriCombinedBand(95, 94), 'Instructional');
    assert.equal(philIriCombinedBand(100, 45), 'Frustration');

    // Learner has 100% oral reading fluency, 94% standalone COMPREHENSION, a flagged doc, and a 23% Reading OMR quiz
    const profileA = buildStudentGrowthProfile({
      learnerRecord: { readingLevel: 'Independent', comprehensionLevel: 'Independent' },
      assessments: [
        {
          _id: 'flu1',
          type: 'READING_FLUENCY',
          subject: 'Reading',
          title: 'Stage 2 Oral Fluency',
          accuracy: 100,
          wpm: 120,
          score: 100,
          status: 'approved',
          comprehensionScore: 94,
          date: '2026-10-01T08:00:00Z',
        },
        {
          _id: 'comp1',
          type: 'COMPREHENSION',
          subject: 'Reading',
          title: 'Stage 2 Comprehension',
          score: 94,
          status: 'approved',
          date: '2026-10-01T08:00:00Z',
        },
        {
          _id: 'compFlagged',
          type: 'COMPREHENSION',
          subject: 'Reading',
          title: 'Flagged Invalid Attempt',
          score: 30,
          status: 'flagged',
          date: '2026-10-02T08:00:00Z',
        },
        {
          _id: 'omr1',
          type: 'OMR',
          subject: 'Reading',
          title: 'Weekly Phonics OMR Quiz',
          score: 23,
          status: 'approved',
          date: '2026-10-05T08:00:00Z',
        },
      ],
      interventions: [],
      subjectScope: 'Reading',
    });

    assert.equal(profileA.overview.readingGrowth.oralAccuracyLatest, 100);
    assert.equal(profileA.overview.readingGrowth.compLatest, 94);
    assert.equal(profileA.overview.readingGrowth.compDelta, null); // Single paired Stage 2 sitting, not double-counted

    // Embedded READING_FLUENCY comprehension fallback when no standalone COMPREHENSION doc exists
    const profileB = buildStudentGrowthProfile({
      learnerRecord: {},
      assessments: [
        {
          _id: 'fluOnly',
          type: 'READING_FLUENCY',
          subject: 'Reading',
          accuracy: 98,
          wpm: 110,
          score: 98,
          status: 'approved',
          comprehension: { score: 92 },
          date: '2026-10-10T08:00:00Z',
        },
      ],
      interventions: [],
      subjectScope: 'Reading',
    });
    assert.equal(profileB.overview.readingGrowth.compLatest, 92);

    const root = process.cwd();
    const philIriSyncSrc = fs.readFileSync(path.join(root, 'src/lib/philIriSync.ts'), 'utf8');
    const profileViewSrc = fs.readFileSync(path.join(root, 'src/components/LearnerProfileView.tsx'), 'utf8');
    const teacherApiSrc = fs.readFileSync(path.join(root, 'src/app/api/teacher/learners/[id]/route.ts'), 'utf8');
    const coordApiSrc = fs.readFileSync(path.join(root, 'src/app/api/coordinator/learners/[id]/route.ts'), 'utf8');

    assert.ok(
      philIriSyncSrc.includes("type: 'COMPREHENSION'") && !philIriSyncSrc.includes("{ type: 'OMR', ...subjectQuery }"),
      'philIriSync must keep Stage 2 COMPREHENSION separate from OMR quizzes'
    );
    assert.ok(profileViewSrc.includes('displayedCompScore'), 'LearnerProfileView must derive comprehension sub-label from displayedCompScore');
    assert.ok(teacherApiSrc.includes('healLearnerPhilIriIfNeeded'), 'Teacher learner profile API must self-heal stale Phil-IRI cache');
    assert.ok(coordApiSrc.includes('healLearnerPhilIriIfNeeded'), 'Coordinator learner profile API must self-heal stale Phil-IRI cache');
  });

  it('7. scopes /api/class-record/matrix and /api/class-record/cohorts strictly to teacher-assigned learners', () => {
    const root = process.cwd();
    const matrixSrc = fs.readFileSync(path.join(root, 'src/app/api/class-record/matrix/route.ts'), 'utf8');
    const cohortsSrc = fs.readFileSync(path.join(root, 'src/app/api/class-record/cohorts/route.ts'), 'utf8');

    assert.ok(matrixSrc.includes("actor.role === 'teacher'"), 'matrix route must branch on teacher role');
    assert.ok(matrixSrc.includes('getTeacherSubject(actor)'), 'matrix route must resolve teacherSubject');
    assert.ok(matrixSrc.includes('getTeacherLearnerFilter(actor.id, teacherSubject)'), 'matrix route must scope learners via getTeacherLearnerFilter');
    assert.ok(matrixSrc.includes('...teacherLearnerFilter'), 'matrix route LearnerRecord.find must include teacherLearnerFilter');
    assert.ok(cohortsSrc.includes('getTeacherSubject(actor)'), 'cohorts route must resolve teacherSubject for teachers');
    assert.ok(cohortsSrc.includes('getTeacherLearnerFilter(actor.id, teacherSubject)'), 'cohorts route must scope cohorts via getTeacherLearnerFilter');
  });
});
