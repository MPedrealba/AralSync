import { NextRequest, NextResponse } from 'next/server';
import connectDB from '../../../../../../database/db';
import Question from '../../../../../../models/Question';
import ReadingPassage from '../../../../../../models/ReadingPassage';
import LearningMaterial from '../../../../../../models/LearningMaterial';
import AnswerKey from '../../../../../../models/AnswerKey';
import User from '../../../../../../models/User';
import { requireAuth, authErrorResponse, AuthError } from '@/lib/auth';
export const maxDuration = 60;
import { buildTopicSections } from '@/lib/questionnaireSections';

const LETTERS = ['A', 'B', 'C', 'D'];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function shuffleChoices(choices: string[], correctLetter: string): { shuffledChoices: string[]; newCorrectAnswer: string } {
  const letters = ['A', 'B', 'C', 'D'];
  const cleanLetter = (correctLetter || 'A').toUpperCase().trim().slice(0, 1);
  const correctIdx = letters.indexOf(cleanLetter);
  const correctText = choices[correctIdx >= 0 && correctIdx < choices.length ? correctIdx : 0];

  // Fisher-Yates shuffle
  const shuffled = [...choices];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const newIdx = shuffled.indexOf(correctText);
  const newLetter = newIdx >= 0 && newIdx < letters.length ? letters[newIdx] : 'A';
  return { shuffledChoices: shuffled, newCorrectAnswer: newLetter };
}

/**
 * POST /api/teacher/questionnaire/generate-aral
 * Builds a standardized OMR assessment questionnaire directly grounded in the
 * official DepEd ARAL Program learning materials and reading selections.
 * 
 * Supports both topic-based generation (by reading competency) and passage-based.
 * No OpenAI is called.
 */
export async function POST(req: NextRequest) {
  try {
    const authUser = await requireAuth(req, ['teacher']);
    await connectDB();

    const body = await req.json();
    const rawType = body?.assessmentType;
    const assessmentType: 'quiz' | 'exam' | 'pre-test' | 'post-test' =
      rawType === 'exam' || rawType === 'pre-test' || rawType === 'post-test' ? rawType : 'quiz';

    // Parse topics (supports array of 1-2 topics or single topic)
    let requestedTopics: string[] = [];
    if (Array.isArray(body?.topics)) {
      requestedTopics = body.topics.filter((t: any) => typeof t === 'string' && t.trim().length > 0);
    } else if (body?.topic && typeof body.topic === 'string' && body.topic.trim()) {
      requestedTopics = [body.topic.trim()];
    }

    const passageId = body?.passageId;
    const materialId = body?.materialId;
    let materialDoc: any = null;
    if (materialId) {
      materialDoc = await LearningMaterial.findById(materialId).lean();
    }
    const targetCount = Math.min(50, Math.max(5, Number(body?.count) || (assessmentType === 'quiz' ? 10 : (assessmentType === 'exam' ? 50 : 20))));
    const writtenCount = Math.max(0, Math.min(targetCount, Number(body?.writtenCount) || 0));
    const allowRetake = Boolean(body?.allowRetake);

    // 1. Check teacher's assigned subject
    const user = await User.findById(authUser.id).select('assignedSubject specialization').lean();
    const assignedSubject = (user as any)?.assignedSubject;
    if (assignedSubject && assignedSubject !== 'All' && assignedSubject !== body?.subject && assignedSubject !== 'Reading') {
      return NextResponse.json(
        {
          success: false,
          error: `You are assigned to ${assignedSubject}. You can only generate assessments for your assigned subject.`,
        },
        { status: 403 }
      );
    }

    const targetSubject = body?.subject || (assignedSubject && assignedSubject !== 'All' ? assignedSubject : 'Reading');

    let finalTopic = '';
    let finalTopicsList: string[] = [];
    let selectedQuestions: any[] = [];
    let passageTitle = '';
    let passageText = '';

    // 2. Generate according to assessment type
    if (assessmentType === 'quiz') {
      // ──── QUIZ MODE: Formative weekly assessment (1 or 2 topics only) ────
      if (requestedTopics.length === 0 && !passageId) {
        return NextResponse.json(
          { success: false, error: 'Please select 1 or 2 topics for this weekly quiz.' },
          { status: 400 }
        );
      }
      if (requestedTopics.length > 2) {
        return NextResponse.json(
          { success: false, error: 'A weekly quiz can only cover 1 or 2 topics. For all topics, choose "Comprehensive Exam".' },
          { status: 400 }
        );
      }

      if (requestedTopics.length > 0) {
        finalTopicsList = requestedTopics;
        finalTopic = requestedTopics.join(' & ');

        // Check if teacher already assessed these topics
        if (!allowRetake) {
          for (const t of requestedTopics) {
            const priorKey = await AnswerKey.findOne({
              teacherId: authUser.id,
              $or: [{ topic: t }, { topics: t }],
              assessmentType: 'quiz',
            }).select('title created').lean();

            if (priorKey) {
              return NextResponse.json(
                {
                  success: false,
                  error: `Topic "${t}" was already assessed in a quiz. Check "Allow Retake" to create another quiz for this topic.`,
                  alreadyAssessed: true,
                },
                { status: 400 }
              );
            }
          }
        }

        const aralFilter = targetSubject === 'Reading' ? { source: { $regex: /ARAL/i } } : {};

        if (requestedTopics.length === 1) {
          const t = requestedTopics[0];
          let topicQuestions: any[] = [];
          if (materialId) {
            topicQuestions = await Question.find({
              subject: targetSubject,
              topic: t,
              $or: [
                { materialId },
                ...(materialDoc?.title ? [{ sourceMaterial: materialDoc.title }] : []),
                ...(materialDoc?.title ? [{ source: new RegExp(materialDoc.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }] : []),
              ],
            }).lean();
          }

          const generalQuestions = await Question.find({ subject: targetSubject, topic: t, ...aralFilter }).lean();

          if (topicQuestions.length > 0) {
            const existingIds = new Set(topicQuestions.map((q) => String(q._id)));
            const additional = generalQuestions.filter((q) => !existingIds.has(String(q._id)));
            topicQuestions = [...topicQuestions, ...additional];
          } else {
            topicQuestions = generalQuestions;
          }

          if (topicQuestions.length === 0) {
            return NextResponse.json({ success: false, error: `No questions found in learning materials for topic "${t}".` }, { status: 404 });
          }
          if (topicQuestions.length >= targetCount) {
            selectedQuestions = shuffle(topicQuestions).slice(0, targetCount);
          } else {
            // Strictly cap and cycle within the selected topic pool — never leak foreign topics
            const shuffledUnique = shuffle(topicQuestions);
            const extraNeeded = targetCount - shuffledUnique.length;
            const extra = shuffle(topicQuestions).slice(0, extraNeeded);
            selectedQuestions = [...shuffledUnique, ...extra];
          }
        } else {
          // Exactly 2 topics: split items evenly between them
          const half = Math.floor(targetCount / 2);
          const remainder = targetCount - half;

          let q1: any[] = [];
          let q2: any[] = [];
          if (materialId) {
            const matFilter = {
              $or: [
                { materialId },
                ...(materialDoc?.title ? [{ sourceMaterial: materialDoc.title }] : []),
                ...(materialDoc?.title ? [{ source: new RegExp(materialDoc.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }] : []),
              ],
            };
            q1 = await Question.find({ subject: targetSubject, topic: requestedTopics[0], ...matFilter }).lean();
            q2 = await Question.find({ subject: targetSubject, topic: requestedTopics[1], ...matFilter }).lean();
          }

          const genQ1 = await Question.find({ subject: targetSubject, topic: requestedTopics[0], ...aralFilter }).lean();
          const genQ2 = await Question.find({ subject: targetSubject, topic: requestedTopics[1], ...aralFilter }).lean();

          const q1Ids = new Set(q1.map((q) => String(q._id)));
          q1 = [...q1, ...genQ1.filter((q) => !q1Ids.has(String(q._id)))];
          const q2Ids = new Set(q2.map((q) => String(q._id)));
          q2 = [...q2, ...genQ2.filter((q) => !q2Ids.has(String(q._id)))];

          if (q1.length === 0 && q2.length === 0) {
            return NextResponse.json({ success: false, error: 'No questions found for the selected topics.' }, { status: 404 });
          }

          let set1 = shuffle(q1).slice(0, half);
          let set2 = shuffle(q2).slice(0, remainder);

          if (set1.length < half && q2.length > 0) {
            const extra = shuffle(q2.filter((q) => !set2.some((s) => String(s._id) === String(q._id)))).slice(0, half - set1.length);
            set2 = [...set2, ...extra];
          } else if (set2.length < remainder && q1.length > 0) {
            const extra = shuffle(q1.filter((q) => !set1.some((s) => String(s._id) === String(q._id)))).slice(0, remainder - set2.length);
            set1 = [...set1, ...extra];
          }

          let combined = [...set1, ...set2];
          if (combined.length < targetCount) {
            const pool = [...q1, ...q2];
            const needed = targetCount - combined.length;
            combined = [...combined, ...shuffle(pool).slice(0, needed)];
          }

          selectedQuestions = combined;
        }
      } else if (passageId) {
        // Fallback: Passage-based quiz
        const passage = await ReadingPassage.findById(passageId).lean();
        if (!passage) {
          return NextResponse.json({ success: false, error: 'Reading passage not found.' }, { status: 404 });
        }
        if (!materialDoc && (passage as any).materialId) {
          materialDoc = await LearningMaterial.findById((passage as any).materialId).lean();
        }
        finalTopic = (passage as any).title || 'Reading Comprehension';
        finalTopicsList = [finalTopic];
        passageTitle = (passage as any).title || '';
        passageText = (passage as any).text || (passage as any).content || '';
        const embedded = Array.isArray(passage.questions) ? passage.questions : [];
        const passageQuestions = embedded.map((q: any) => {
          const choices = Array.isArray(q.options) && q.options.length ? q.options : [];
          const ansIdx = choices.indexOf(q.answer);
          const letter = ansIdx >= 0 ? LETTERS[ansIdx] : (['A', 'B', 'C', 'D'].includes(q.answer) ? q.answer : 'A');
          return {
            prompt: q.question || q.prompt,
            choices,
            correctAnswer: letter,
            difficulty: 'mid',
            competencyCode: 'EN-RC',
            competency: 'Reading Comprehension',
            topic: passage.title || '',
          };
        });
        if (passageQuestions.length >= targetCount) {
          selectedQuestions = passageQuestions.slice(0, targetCount);
        } else {
          const needed = targetCount - passageQuestions.length;
          const supplemental = await Question.find({
            subject: targetSubject,
            ...(targetSubject === 'Reading' ? { source: { $regex: /ARAL/i } } : {}),
          }).limit(needed).lean();
          selectedQuestions = [...passageQuestions, ...supplemental];
        }
      }
    } else {
      // ──── COMPREHENSIVE EXAM MODE: Covers the WHOLE set of topics ────
      const examDistinctFilter = {
        subject: targetSubject,
        ...(targetSubject === 'Reading' ? { source: { $regex: /ARAL/i } } : {}),
      };
      const allDistinct = await Question.distinct('topic', examDistinctFilter);
      const allTopics = allDistinct
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .sort((a, b) => a.localeCompare(b));

      if (allTopics.length === 0) {
        return NextResponse.json(
          { success: false, error: 'No curriculum topics found in learning materials for exam generation.' },
          { status: 404 }
        );
      }

      finalTopic = 'Whole Curriculum';
      finalTopicsList = allTopics;

      // Balanced distribution: evenly allocate questions across every single topic
      const numTopics = allTopics.length;
      const basePerTopic = Math.floor(targetCount / numTopics);
      const remainder = targetCount % numTopics;

      const questionsByTopic: Record<string, any[]> = {};
      for (const t of allTopics) {
        let poolForTopic: any[] = [];
        if (materialId) {
          poolForTopic = await Question.find({
            subject: targetSubject,
            topic: t,
            $or: [
              { materialId },
              ...(materialDoc?.title ? [{ sourceMaterial: materialDoc.title }] : []),
              ...(materialDoc?.title ? [{ source: new RegExp(materialDoc.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }] : []),
            ],
          }).lean();
        }
        const general = await Question.find({
          subject: targetSubject,
          topic: t,
          ...(targetSubject === 'Reading' ? { source: { $regex: /ARAL/i } } : {}),
        }).lean();
        const existingIds = new Set(poolForTopic.map((q) => String(q._id)));
        poolForTopic = [...poolForTopic, ...general.filter((q) => !existingIds.has(String(q._id)))];
        questionsByTopic[t] = poolForTopic;
      }

      let examPool: any[] = [];
      allTopics.forEach((t, idx) => {
        const quota = basePerTopic + (idx < remainder ? 1 : 0);
        const avail = shuffle(questionsByTopic[t] || []);
        examPool.push(...avail.slice(0, quota));
      });

      // If any topic had fewer questions than its quota, fill remainder from surplus pool within verified topics
      if (examPool.length < targetCount) {
        const usedIds = new Set(examPool.map((q) => String(q._id)));
        const surplus: any[] = [];
        for (const t of allTopics) {
          const unused = (questionsByTopic[t] || []).filter((q: any) => !usedIds.has(String(q._id)));
          surplus.push(...unused);
        }
        examPool.push(...shuffle(surplus).slice(0, targetCount - examPool.length));
      }

      selectedQuestions = examPool;
    }

    if (selectedQuestions.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Could not assemble questions for the requested assessment.' },
        { status: 422 }
      );
    }

    // Group questions by topic to build official DepEd sections
    const getTopicName = (q: any) => (q.topic || q.competency || finalTopic || 'General').trim();
    const topicMap = new Map<string, any[]>();
    for (const q of selectedQuestions) {
      const t = getTopicName(q);
      if (!topicMap.has(t)) topicMap.set(t, []);
      topicMap.get(t)!.push(q);
    }
    const groupedList = Array.from(topicMap.entries()).map(([topic, questions]) => ({
      topic,
      questions,
    }));
    const { sections, orderedQuestions } = buildTopicSections(groupedList, targetSubject);

    const itemCount = orderedQuestions.length;
    const questions = orderedQuestions.map((q, i) => {
      const mode = (i >= itemCount - writtenCount ? 'written' : 'mc') as 'mc' | 'written';
      const rawChoices = Array.isArray(q.choices) ? q.choices : [];
      const rawAns = q.correctAnswer || 'A';

      let finalChoices = rawChoices;
      let finalAns = rawAns;

      if (mode === 'mc' && rawChoices.length > 0) {
        const { shuffledChoices, newCorrectAnswer } = shuffleChoices(rawChoices, rawAns);
        finalChoices = shuffledChoices;
        finalAns = newCorrectAnswer;
      }

      return {
        number: i + 1,
        id: `q${i + 1}`,
        prompt: q.prompt,
        choices: finalChoices,
        correctAnswer: finalAns,
        mode,
        difficulty: q.difficulty === 'easy' ? 'Easy' : q.difficulty === 'hard' ? 'Hard' : 'Average',
        competencyCode: q.competencyCode || (targetSubject === 'Math' ? 'M7NS-ARAL' : targetSubject === 'Science' ? 'S7ES-ARAL' : 'EN7RC-ARAL'),
        competency: q.competency || q.topic || finalTopic,
        topic: q.topic || finalTopic,
        sectionPart: q.sectionPart,
        sectionTitle: q.sectionTitle,
      };
    });

    const answerLetters = questions.map((q) => q.correctAnswer);
    const structuredAnswers = answerLetters.map((letter, i) => ({
      itemNumber: i + 1,
      correctKey: letter,
    }));

    const subjectDisplay = targetSubject === 'Math' ? 'Mathematics' : targetSubject;
    const autoTitle =
      assessmentType === 'pre-test'
        ? `ARAL Baseline Diagnostic Pre-Test: ${subjectDisplay} (${itemCount} items)`
        : assessmentType === 'post-test'
        ? `ARAL Endline Evaluation Post-Test: ${subjectDisplay} (${itemCount} items)`
        : assessmentType === 'exam'
        ? `Comprehensive Exam: ${subjectDisplay} (${itemCount} items • Whole Curriculum)`
        : (finalTopicsList.length > 1
            ? `Weekly Quiz: ${finalTopicsList.join(' & ')} (${itemCount} items)`
            : `Weekly Quiz: ${finalTopic} (${itemCount} items)`);
    const title =
      typeof body?.title === 'string' && body.title.trim().length > 0
        ? body.title.trim()
        : autoTitle;

    // Save official AnswerKey linked to this teacher and assessment category
    const cleanType = assessmentType.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const answerKey = await AnswerKey.create({
      title,
      subject: targetSubject,
      assessmentType,
      assessmentCategory: assessmentType,
      topic: finalTopic,
      topics: finalTopicsList,
      teacherId: authUser.id,
      materialId: materialDoc?._id || undefined,
      sourceMaterial: materialDoc?.title || undefined,
      items: itemCount,
      totalItems: itemCount,
      examId: null,
      questionnaireId: `Q-${cleanType}-${Date.now()}`,
      answers: answerLetters,
      structuredAnswers,
      answerLetters,
      modes: questions.map((q) => q.mode),
      questions,
      sections,
      passageTitle,
      passageText,
      created: new Date(),
    });

    return NextResponse.json({
      success: true,
      data: {
        title,
        assessmentType,
        assessmentCategory: assessmentType,
        subject: targetSubject,
        topic: finalTopic,
        topics: finalTopicsList,
        materialId: materialDoc?._id ? String(materialDoc._id) : undefined,
        sourceMaterial: materialDoc?.title || undefined,
        gradeLevel: 7,
        itemCount,
        writtenCount,
        questions,
        sections,
        answers: answerLetters,
        bubbleSheetUrl:
          targetSubject === 'Math'
            ? '/bubble-sheets/mathematics-bubble.pdf'
            : targetSubject === 'Science'
            ? '/bubble-sheets/science-bubble.pdf'
            : '/bubble-sheets/reading-bubble.pdf',
        answerKey: {
          id: String(answerKey._id),
          title: answerKey.title,
          assessmentType: answerKey.assessmentType,
          assessmentCategory: answerKey.assessmentCategory || answerKey.assessmentType,
          subject: answerKey.subject,
          topic: answerKey.topic,
          topics: answerKey.topics,
          materialId: materialDoc?._id ? String(materialDoc._id) : undefined,
          sourceMaterial: materialDoc?.title || undefined,
          items: answerKey.items,
          totalItems: answerKey.totalItems,
          sections,
        },
      },
    });
  } catch (error: any) {
    if (error instanceof AuthError) return authErrorResponse(error);
    console.error('Generate ARAL Questionnaire Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
