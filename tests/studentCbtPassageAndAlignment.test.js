const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

describe('Student CBT Reading Passages & Questionnaire-to-CBT Alignment Suite', () => {
  const root = path.resolve(__dirname, '..');
  const studentExamApiSrc = fs.readFileSync(path.join(root, 'src/app/api/student/exams/[id]/route.ts'), 'utf8');
  const studentExamPageSrc = fs.readFileSync(path.join(root, 'src/app/student/exams/[id]/page.tsx'), 'utf8');
  const omrAssessmentsSrc = fs.readFileSync(path.join(root, 'src/app/dashboard/omr-assessments/page.tsx'), 'utf8');
  const genReadingSrc = fs.readFileSync(path.join(root, 'src/app/api/teacher/questionnaire/generate-reading/route.ts'), 'utf8');
  const extractMaterialSrc = fs.readFileSync(path.join(root, 'src/app/api/teacher/questionnaire/extract-material/route.ts'), 'utf8');

  test('student exams API resolves missing Phil-IRI sections, sorts questions by number, and attaches per-item passages/images', () => {
    assert.ok(studentExamApiSrc.includes('buildPhilIriSections'));
    assert.ok(studentExamApiSrc.includes('buildPhilIriFilipinoSections'));
    assert.ok(studentExamApiSrc.includes('rawQuestions.sort'));
    assert.ok(studentExamApiSrc.includes('passageTitle: q.passageTitle || matchedSec?.passageTitle'));
    assert.ok(studentExamApiSrc.includes('passageText: q.passageText || matchedSec?.passageText'));
    assert.ok(studentExamApiSrc.includes('passageImage: q.passageImage || matchedSec?.passageImage'));
    assert.ok(studentExamApiSrc.includes('referenceType: q.referenceType || matchedSec?.referenceType'));
    assert.ok(studentExamApiSrc.includes('sections,'));
  });

  test('student CBT player resolves active section/passage/infographic per question and scrolls to top on section transition', () => {
    assert.ok(studentExamPageSrc.includes('activeSectionLabel'));
    assert.ok(studentExamPageSrc.includes('activePassageText'));
    assert.ok(studentExamPageSrc.includes('activePassageImage'));
    assert.ok(studentExamPageSrc.includes('hasPassageContext'));
    assert.ok(studentExamPageSrc.includes('passageCardRef.current?.scrollTo'));
    assert.ok(studentExamPageSrc.includes('lg:col-span-5'));
    assert.ok(studentExamPageSrc.includes('hasPassageContext ? "lg:col-span-7 space-y-4" : "lg:col-span-12'));
  });

  test('omr-assessments preserves passage metadata on swap and PATCH-syncs doc to AnswerKey before opening Online Modal', () => {
    assert.ok(omrAssessmentsSrc.includes('preserveQuestionOrder'));
    assert.ok(omrAssessmentsSrc.includes('syncDocToAnswerKey'));
    assert.ok(omrAssessmentsSrc.includes('...(q.passageTitle ? { passageTitle: q.passageTitle } : {})'));
    assert.ok(omrAssessmentsSrc.includes('...(q.passageImage ? { passageImage: q.passageImage } : {})'));
    assert.ok(omrAssessmentsSrc.includes('...(q.partNumber ? { partNumber: q.partNumber } : {})'));
    assert.ok(omrAssessmentsSrc.includes('const syncedKey = await syncDocToAnswerKey(doc);'));
  });

  test('generate-reading orders cached and curriculum-bank questions strictly per selection instead of blind _id slice or full shuffle', () => {
    assert.ok(genReadingSrc.includes('function selectQuestionsPerSelectionOrder('));
    assert.ok(genReadingSrc.includes('isMultiSectionBank'));
    assert.ok(!genReadingSrc.includes('finalQuestions.push(...existingQuestions.slice(sIdx * 10, (sIdx + 1) * 10));'));
  });

  test('extract-material returns sections and passageImage from MongoDB cache hits', () => {
    assert.ok(extractMaterialSrc.includes('sections: (existingKey as any).sections || []'));
    assert.ok(extractMaterialSrc.includes('passageImage: (existingKey as any).passageImage || undefined'));
  });
});
