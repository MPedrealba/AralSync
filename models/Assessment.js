const mongoose = require('mongoose');

const AssessmentSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['OMR', 'READING_FLUENCY', 'COMPREHENSION'] },
  subject: { type: String, enum: ['Math', 'Reading', 'Science', 'English', 'Filipino', 'Reading - Filipino', 'Reading - English'] },
  title: { type: String },
  score: { type: Number },
  wpm: { type: Number }, // Optional, mainly for oral reading
  accuracy: { type: Number }, // reading fluency
  pauses: { type: Number }, // reading fluency
  durationSec: { type: Number }, // reading fluency
  wer: { type: Number }, // Word Error Rate vs reference passage (0-100)
  // ── Librosa acoustic features (from Python AI service) ──
  silenceSec: { type: Number }, // total silence duration in seconds
  silenceRatio: { type: Number }, // silence / total duration (0-1)
  pacing: { type: Number }, // inter-onset interval CV (lower = more consistent pacing)
  hesitations: { type: Number }, // count of detected hesitation patterns
  longestPause: { type: Number }, // longest continuous pause in seconds
  speechDurationSec: { type: Number }, // speech-only portion of the recording
  pauseTotalSec: { type: Number }, // total time spent pausing
  pauseAvgSec: { type: Number }, // average pause length
  pacingMean: { type: Number }, // mean inter-onset interval (speech rhythm)
  // ── Phil-IRI miscue engine (word-alignment derived) ──
  wordsAttempted: { type: Number }, // words in passage attempted by reader
  miscueTotal: { type: Number }, // total miscues (formula numerator)
  miscueBreakdown: {
    mispronunciations: { type: Number, default: 0 },
    substitutions: { type: Number, default: 0 },
    omissions: { type: Number, default: 0 },
    insertions: { type: Number, default: 0 },
    repetitions: { type: Number, default: 0 },
    reversals: { type: Number, default: 0 },
  },
  stutterCount: { type: Number, default: 0 }, // repetition runs of 3+ copies
  miscueItems: [
    {
      type: { type: String }, // match|mispronunciation|substitution|omission|insertion|repetition|reversal
      position: { type: Number, default: null },
      expected: { type: String, default: null },
      spoken: { type: String, default: null },
    },
  ],
  status: { type: String, enum: ['pending', 'approved', 'flagged'], default: 'pending' }, // teacher validation
  pairedAssessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assessment' },
  notes: { type: String }, // reading fluency / teacher notes
  competency: { type: String },
  masteryLevel: { type: String },
  combinedLevel: { type: String }, // Phil-IRI combined level (WR accuracy + comprehension)
  comprehensionScore: { type: Number },
  comprehensionLevel: { type: String },
  comprehension: {
    score: { type: Number },
    masteryLevel: { type: String },
    combinedLevel: { type: String },
    totalQuestions: { type: Number },
    correctAnswers: { type: Number },
    answers: { type: mongoose.Schema.Types.Mixed },
  },
  passageTitle: { type: String }, // comprehension passage
  // ── Hybrid scoring (MC auto-graded + manual written items) ──
  totalItems: { type: Number }, // all items (MC + written)
  scoredItems: { type: Number }, // MC items answered correctly (auto-graded)
  mcTotal: { type: Number }, // number of multiple-choice items
  writtenMax: { type: Number, default: 0 }, // max points available on written items
  writtenScore: { type: Number, default: 0 }, // points the teacher awarded on written items
  gradingStatus: { type: String, enum: ['complete', 'partial'], default: 'complete' },
  answerKeyRef: { type: mongoose.Schema.Types.ObjectId, ref: 'AnswerKey' },
  assessmentCategory: { type: String, enum: ['quiz', 'exam', 'pre-test', 'post-test', 'gst'], default: 'quiz' },
  gstRawScore: { type: Number, default: null },
  gstStage: { type: Number, enum: [1, 2], default: null },
  topics: { type: [String], default: [] },
  writtenItems: { type: [{ index: Number, prompt: String, max: Number }], default: [] },
  writtenItemResults: {
    type: [
      {
        index: Number,
        prompt: String,
        score: Number,
        max: Number,
        matchType: String,
        conceptBadge: String,
        teacherRemediationNote: String,
      },
    ],
    default: [],
  },
  // ── OMR Scanned Sheet Image & Detected Answers ──
  omrSheetUrl: { type: String, default: null },
  omrOriginalFilename: { type: String, default: null },
  detectedAnswers: [{ type: String }],
  subskills: [
    {
      name: { type: String },
      category: { type: String },
      status: { type: String },
      score: { type: Number },
      correct: { type: Number },
      total: { type: Number },
    },
  ],
  // ── Delivery Mode & Online CBT Answers ──
  deliveryMode: { type: String, enum: ['paper', 'online'], default: 'paper' },
  studentAnswers: [{ type: String }],
  timeSpentSec: { type: Number, default: 0 },
  date: { type: Date, default: Date.now }
}, { timestamps: true });

AssessmentSchema.index(
  { studentId: 1, answerKeyRef: 1 },
  {
    unique: true,
    partialFilterExpression: { answerKeyRef: { $exists: true, $type: 'objectId' } },
  }
);
AssessmentSchema.index({ studentId: 1, date: -1 });
AssessmentSchema.index({ subject: 1, date: -1 });
AssessmentSchema.index({ type: 1, status: 1 });

module.exports = mongoose.models.Assessment || mongoose.model('Assessment', AssessmentSchema);
