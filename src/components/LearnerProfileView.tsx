"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useReactToPrint } from "react-to-print";
import {
  ArrowLeft,
  ShieldCheck,
  FileCheck2,
  Eye,
  TrendingUp,
  TrendingDown,
  Minus,
  Award,
  FileText,
  Printer,
  ChevronDown,
  ChevronUp,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Mic,
  ClipboardCheck,
  BarChart3,
  Target,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import OMRSheetViewerModal, { OMRSheetViewerItem } from "@/components/OMRSheetViewerModal";
import {
  philIriComprehensionBand,
  philIriOralBand,
  philIriCombinedBand,
  type StudentGrowthProfile,
  type IndividualAssessmentAnalysis,
  type AggregatedTopicMetric,
  type SubskillBreakdownItem,
  type GrowthTimelinePoint,
} from "@/lib/studentGrowthAnalytics";

export interface OmrAssessmentItem {
  id: string;
  date: string;
  title: string;
  subject: string;
  score: number;
  mastery: string;
  category?: string;
  assessmentCategory?: string;
  omrSheetUrl?: string | null;
  detectedAnswers?: Array<string | null>;
  answerKeyAnswers?: Array<string | null>;
  totalItems?: number | null;
  scoredItems?: number | null;
  mcTotal?: number | null;
  writtenScore?: number;
  writtenMax?: number;
  writtenItems?: Array<{ index: number; prompt: string; max: number }>;
  deliveryMode?: string;
  analysis?: IndividualAssessmentAnalysis;
}

export interface ReadingAssessmentItem {
  id: string;
  date: string;
  title: string;
  accuracy: string;
  fluency: number;
  pauses: number;
  masteryLevel?: string | null;
  combinedLevel?: string | null;
  analysis?: IndividualAssessmentAnalysis;
}

export interface ComprehensionAssessmentItem {
  id: string;
  date: string;
  passage: string;
  score: number;
  wpm?: number | null;
  mastery?: string | null;
  analysis?: IndividualAssessmentAnalysis;
}

export interface InterventionLedgerItem {
  id: string;
  title: string;
  category?: string | null;
  subject?: string | null;
  weakness?: string | null;
  assignedDate: string;
  status: string;
  gradeScore?: number | string | null;
  maxPoints?: number | null;
  teacherRemarks?: string | null;
}

export interface LearnerProfileData {
  id: string;
  studentId?: string;
  teacherSubject?: string;
  activeSubjectScope?: string;
  learner?: {
    name?: string;
    studentNumber?: string;
    gradeLevel?: number;
    section?: string;
    guardian?: string;
    contact?: string;
    address?: string;
  };
  performanceLevel?: string;
  riskClassification?: string;
  philIri?: {
    readingLevel?: string;
    oralReadingAccuracy?: number | null;
    oralReadingWpm?: number | null;
    oralReadingLevel?: string | null;
    comprehensionScore?: number | null;
    comprehensionLevel?: string | null;
    combinedReadingLevel?: string | null;
    gstScore?: number | null;
    gstStatus?: string;
  } | null;
  prePostGrowth?: {
    hasData: boolean;
    baselineScore: number | null;
    postTestScore: number | null;
    gainDelta: number | null;
    gainStatus: string;
    preTestDate?: string | null;
    postTestDate?: string | null;
    bySubject?: Record<
      string,
      { baseline: number | null; postTest: number | null; delta: number | null; status: string }
    >;
  };
  omrAssessments?: OmrAssessmentItem[];
  readingAssessments?: ReadingAssessmentItem[];
  comprehensionAssessments?: ComprehensionAssessmentItem[];
  interventions?: InterventionLedgerItem[];
  growthAnalytics?: StudentGrowthProfile;
}

export interface LearnerProfileViewProps {
  data: LearnerProfileData;
  scopedGrowthSubjects: string[];
  omrLabelPrefix: string;
  showReadingAssessments: boolean;
  backHref: string;
  backLabel: string;
  userRole: "teacher" | "coordinator";
  activeSubjectFilter?: string;
  onSubjectFilterChange?: (nextSubject: string) => void;
}

const riskStyles: Record<string, { bg: string; text: string; border: string }> = {
  "High Risk": { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200" },
  "Moderate Risk": { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  "Low Risk": { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  "Pending Assessment": { bg: "bg-slate-100", text: "text-slate-700", border: "border-slate-200" },
};

const masteryPill: Record<string, string> = {
  Proficient: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Independent: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Approaching: "bg-blue-50 text-blue-700 border-blue-200",
  Instructional: "bg-amber-50 text-amber-800 border-amber-200",
  Developing: "bg-amber-50 text-amber-800 border-amber-200",
  Beginning: "bg-rose-50 text-rose-700 border-rose-200",
  Frustration: "bg-rose-50 text-rose-700 border-rose-200",
  "Non-Reader": "bg-rose-100 text-rose-800 border-rose-300",
};

const fmtDate = (d?: string | null) => {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

function renderCategoryBadge(category?: string, title: string = "") {
  const t = title.toLowerCase();
  const cat =
    category ||
    (t.includes("pre-test") || t.includes("pretest") || t.includes("baseline")
      ? "pre-test"
      : t.includes("post-test") || t.includes("posttest") || t.includes("endline")
      ? "post-test"
      : t.includes("exam")
      ? "exam"
      : "quiz");

  if (cat === "pre-test") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
        <FileCheck2 className="h-2.5 w-2.5 text-amber-700" /> Pre-Test
      </span>
    );
  }
  if (cat === "post-test") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
        <TrendingUp className="h-2.5 w-2.5 text-emerald-700" /> Post-Test
      </span>
    );
  }
  if (cat === "exam") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-800 border border-purple-200">
        <Award className="h-2.5 w-2.5 text-purple-700" /> Exam
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-900 border border-blue-200">
      <FileText className="h-2.5 w-2.5 text-blue-700" /> Quiz
    </span>
  );
}

const GrowthChartTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: GrowthTimelinePoint }>;
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur-xs text-xs max-w-[240px]">
      <p className="font-bold text-slate-900 truncate">{pt.label}</p>
      <p className="text-[11px] text-slate-500 mt-0.5">
        {pt.shortDate} &bull; {pt.subject} ({pt.category})
      </p>
      <div className="mt-2 flex items-center justify-between gap-4 border-t border-slate-100 pt-1.5">
        <span className="text-slate-600 font-medium">Score:</span>
        <span className="font-extrabold text-red-800">{pt.rawDisplay}</span>
      </div>
      {pt.wpm != null && (
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-600 font-medium">Reading Speed:</span>
          <span className="font-bold text-slate-800">{pt.wpm} WPM</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600 font-medium">Mastery:</span>
        <span className="font-bold text-slate-800">{pt.masteryLevel}</span>
      </div>
    </div>
  );
};

export default function LearnerProfileView({
  data,
  scopedGrowthSubjects,
  omrLabelPrefix,
  showReadingAssessments,
  backHref,
  backLabel,
  userRole,
  activeSubjectFilter = "All",
  onSubjectFilterChange,
}: LearnerProfileViewProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [viewingSheet, setViewingSheet] = useState<OMRSheetViewerItem | null>(null);
  const [expandedOmrId, setExpandedOmrId] = useState<string | null>(null);
  const [expandedReadingId, setExpandedReadingId] = useState<string | null>(null);
  const [expandedCompId, setExpandedCompId] = useState<string | null>(null);
  const [missedOnlyMap, setMissedOnlyMap] = useState<Record<string, boolean>>({});

  const l = data.learner || {};
  const initials = String(l.name || "ST")
    .split(" ")
    .filter(Boolean)
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `AralSync_Growth_Report_${String(l.name || "Learner").replace(/\s+/g, "_")}`,
    pageStyle: `
      @page { size: A4 portrait; margin: 12mm; }
      @media print {
        body { background: white !important; }
        .no-print { display: none !important; }
      }
    `,
  });

  const growth: StudentGrowthProfile | undefined = data.growthAnalytics;
  const ov = growth?.overview;
  const riskStyle = riskStyles[data.riskClassification || ""] ?? {
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
  };

  const canSwitchSubjects = data.teacherSubject === "All" || userRole === "coordinator";
  const subjectTabs = ["All", "Reading", "Math", "Science"];

  const primaryDelta = ov?.prePostDelta ?? ov?.firstToLatestDelta ?? null;
  const primaryBaseline = ov?.baselineScore ?? ov?.firstScore ?? null;
  const primaryLatest = ov?.postTestScore ?? ov?.latestScore ?? null;

  const displayedOralAccuracy =
    ov?.readingGrowth?.oralAccuracyLatest != null
      ? ov.readingGrowth.oralAccuracyLatest
      : data.philIri?.oralReadingAccuracy ?? null;
  const displayedCompScore =
    ov?.readingGrowth?.compLatest != null
      ? ov.readingGrowth.compLatest
      : data.philIri?.comprehensionScore ?? null;
  const displayedOralLevel =
    displayedOralAccuracy != null
      ? philIriOralBand(displayedOralAccuracy, data.philIri?.oralReadingLevel)
      : data.philIri?.oralReadingLevel || null;
  const displayedCompLevel =
    displayedCompScore != null
      ? philIriComprehensionBand(displayedCompScore)
      : data.philIri?.comprehensionLevel || null;
  const displayedCombinedLevel =
    displayedOralAccuracy != null || displayedCompScore != null
      ? philIriCombinedBand(
          displayedOralAccuracy,
          displayedCompScore,
          data.philIri?.oralReadingLevel
        )
      : data.philIri?.combinedReadingLevel || null;
  const displayedHeroPhilIriLevel =
    displayedCombinedLevel ||
    (data.philIri?.readingLevel && data.philIri.readingLevel !== "Not Assessed"
      ? data.philIri.readingLevel
      : null);

  const omrAssessments = Array.isArray(data.omrAssessments) ? data.omrAssessments : [];
  const readingAssessments = Array.isArray(data.readingAssessments) ? data.readingAssessments : [];
  const comprehensionAssessments = Array.isArray(data.comprehensionAssessments)
    ? data.comprehensionAssessments
    : [];
  const interventions = Array.isArray(data.interventions) ? data.interventions : [];

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50 p-3.5 sm:p-6 md:p-8">
      {/* Top Toolbar */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
        <div>
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{backLabel}</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canSwitchSubjects && onSubjectFilterChange && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
              {subjectTabs.map((subj) => {
                const active = (activeSubjectFilter || "All") === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => onSubjectFilterChange(subj)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-red-800 text-white shadow-2xs"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    {subj === "All" ? "All Subjects" : subj}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => handlePrint()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-red-800" />
            <span>Print Growth Report</span>
          </button>
        </div>
      </div>

      {/* Printable Report Body */}
      <div ref={printRef} className="space-y-6">
        {/* 1. Learner Hero Profile Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="h-20 bg-gradient-to-r from-red-900 via-red-800 to-rose-700" />
          <div className="px-4 sm:px-6 pb-5">
            <div className="-mt-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex flex-col sm:flex-row items-center sm:items-end gap-3 sm:gap-5 text-center sm:text-left">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-white bg-red-800 text-xl font-extrabold text-white shadow-md">
                  {initials}
                </div>
                <div className="pb-0.5">
                  <h1 className="text-xl font-extrabold text-slate-900">{l.name}</h1>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Student No: <span className="font-mono font-semibold text-slate-700">{l.studentNumber || "—"}</span> &middot; Grade {l.gradeLevel} - {l.section}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
                <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${riskStyle.bg} ${riskStyle.text} ${riskStyle.border}`}>
                  {data.riskClassification}
                </span>
                <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${masteryPill[data.performanceLevel || ""] || "bg-slate-100 text-slate-700 border-slate-200"}`}>
                  Mastery: {data.performanceLevel || "—"}
                </span>
                {showReadingAssessments && displayedHeroPhilIriLevel && (
                  <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${masteryPill[displayedHeroPhilIriLevel] || "bg-slate-100 text-slate-700 border-slate-200"}`}>
                    Phil-IRI: {displayedHeroPhilIriLevel}
                  </span>
                )}
              </div>
            </div>

            {/* Demographic Strip */}
            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs sm:grid-cols-4">
              <InfoItem label="Grade & Section" value={`Grade ${l.gradeLevel ?? "—"} - ${l.section || "—"}`} />
              <InfoItem label="Guardian" value={l.guardian || "—"} />
              <InfoItem label="Contact" value={l.contact || "—"} />
              <InfoItem label="Address" value={l.address || "—"} />
            </div>
          </div>
        </div>

        {/* 2. Executive Growth KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Overall Growth Delta
              </p>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`text-2xl font-black ${
                  primaryDelta != null
                    ? primaryDelta > 0
                      ? "text-emerald-700"
                      : primaryDelta < 0
                      ? "text-rose-700"
                      : "text-slate-800"
                    : "text-slate-400"
                }`}
              >
                {primaryDelta != null ? (primaryDelta > 0 ? `+${primaryDelta}%` : `${primaryDelta}%`) : "—"}
              </span>
              {primaryBaseline != null && primaryLatest != null && (
                <span className="text-xs font-semibold text-slate-500">
                  ({primaryBaseline}% &rarr; {primaryLatest}%)
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {ov?.prePostDelta != null
                ? "Pre-Test to Post-Test gain"
                : ov?.firstToLatestDelta != null
                ? "First to latest evaluation"
                : "Needs 2+ evaluations"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Average Score
              </p>
              <BarChart3 className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-slate-900">
              {ov?.overallAvgScore != null ? `${ov.overallAvgScore}%` : "—"}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Across {ov?.totalEvaluations ?? 0} evaluated result{(ov?.totalEvaluations ?? 0) === 1 ? "" : "s"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                ARAL Tasks Progress
              </p>
              <Target className="h-4 w-4 text-red-800" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">
                {ov?.completedInterventions ?? 0}/{ov?.totalInterventions ?? 0}
              </span>
              {ov?.avgInterventionPct != null && (
                <span className="text-xs font-bold text-emerald-700">
                  ({ov.avgInterventionPct}% avg)
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {ov?.totalInterventions ? `${ov.interventionCompletionPct}% completion rate` : "No tasks assigned yet"}
            </p>
          </div>

          {showReadingAssessments ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Phil-IRI GST &amp; Fluency
                </p>
                <BookOpen className="h-4 w-4 text-amber-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">
                  {data.philIri?.gstScore != null ? `${data.philIri.gstScore}/40` : "—"}
                </span>
                {ov?.readingGrowth?.wpmLatest != null && (
                  <span className="text-xs font-bold text-blue-700">
                    {ov.readingGrowth.wpmLatest} WPM
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 truncate">
                {data.philIri?.gstStatus || "Unassessed"}
                {ov?.readingGrowth?.oralAccuracyLatest != null
                  ? ` · ${ov.readingGrowth.oralAccuracyLatest}% Oral Acc`
                  : ""}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Mastery Status
                </p>
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900">
                {data.performanceLevel || "—"}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {omrAssessments[0]
                  ? `Latest: ${omrAssessments[0].score}% (${fmtDate(omrAssessments[0].date)})`
                  : "Awaiting first evaluation"}
              </p>
            </div>
          )}
        </div>

        {/* 3. Overall Growth Narrative & Trajectory Chart */}
        {growth && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Narrative & Insights */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-800 border border-red-200">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm font-bold text-slate-900">
                    Overall Growth &amp; Diagnostic Summary
                  </h2>
                </div>
                <p className="text-sm font-bold text-slate-900 leading-snug">
                  {growth.narrative.headline}
                </p>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {growth.narrative.growthSummary}
                </p>

                <div className="mt-4 space-y-2.5">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Strongest Areas
                    </p>
                    <p className="mt-1 text-xs text-emerald-950 leading-relaxed">
                      {growth.narrative.strengthSummary}
                    </p>
                  </div>

                  <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-rose-800 flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                      Priority Gaps &amp; Weaknesses
                    </p>
                    <p className="mt-1 text-xs text-rose-950 leading-relaxed">
                      {growth.narrative.focusSummary}
                    </p>
                  </div>
                </div>
              </div>

              {/* Difficulty Breakdown Strip */}
              {growth.difficultySummary.length > 0 && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Accuracy by Question Difficulty
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {growth.difficultySummary.map((d) => (
                      <div key={d.difficulty} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <p className="text-[10px] font-bold text-slate-500">{d.difficulty}</p>
                        <p className={`text-sm font-black ${d.score >= 75 ? "text-emerald-700" : d.score >= 50 ? "text-amber-700" : "text-rose-700"}`}>
                          {d.score}%
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {d.correct}/{d.total}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Growth Timeline Chart */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Evaluation &amp; Remediation Growth Trajectory
                  </h2>
                  <p className="text-xs text-slate-500">
                    Chronological performance across Pre-Tests, Quizzes, Reading Checks, ARAL Tasks, and Post-Tests
                  </p>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  Target Mastery: 75%
                </span>
              </div>

              {growth.timeline.length === 0 ? (
                <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400">
                  No scored evaluations or graded ARAL tasks recorded yet for this learner.
                </div>
              ) : (
                <div className="h-64 sm:h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={growth.timeline}
                      margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
                    >
                      <defs>
                        <linearGradient id="growthScoreGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#991b1b" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#991b1b" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis
                        dataKey="shortDate"
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v: number) => `${v}%`}
                      />
                      <Tooltip content={<GrowthChartTooltip />} />
                      <ReferenceLine
                        y={75}
                        stroke="#10b981"
                        strokeDasharray="4 4"
                        label={{
                          value: "75%",
                          position: "right",
                          fill: "#059669",
                          fontSize: 10,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#991b1b"
                        strokeWidth={2.5}
                        fill="url(#growthScoreGrad)"
                        dot={{ r: 4, fill: "#991b1b", strokeWidth: 2, stroke: "#fff" }}
                        activeDot={{ r: 6 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Overall Strengths & Weaknesses Breakdown */}
        {growth && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Strong Areas */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Where the Student is Strong (&ge; 75%)
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                  {growth.strengths.length} area{growth.strengths.length === 1 ? "" : "s"}
                </span>
              </div>

              {growth.strengths.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No competencies or subskills have reached &ge; 75% mastery yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {growth.strengths.map((m) => (
                    <TopicBarRow key={`${m.subject}-${m.name}`} metric={m} tone="emerald" />
                  ))}
                </div>
              )}
            </div>

            {/* Weak & Developing Areas */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4.5 w-4.5 text-rose-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Where the Student Needs Support (&lt; 75%)
                  </h3>
                </div>
                <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                  {growth.weaknesses.length + growth.developing.length} area{growth.weaknesses.length + growth.developing.length === 1 ? "" : "s"}
                </span>
              </div>

              {growth.weaknesses.length === 0 && growth.developing.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  {growth.allTopicMetrics.length === 0
                    ? "Evaluate an OMR, CBT, or Reading assessment to surface topic strengths and weaknesses."
                    : "Great progress — no weak areas below 75% detected."}
                </p>
              ) : (
                <div className="space-y-3">
                  {[...growth.weaknesses, ...growth.developing].map((m) => (
                    <TopicBarRow
                      key={`${m.subject}-${m.name}`}
                      metric={m}
                      tone={m.tier === "Weak" ? "rose" : "amber"}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. Phil-IRI Reading Profile & Miscue Diagnosis (Reading Scope) */}
        {showReadingAssessments &&
          (data.philIri || growth?.readingDiagnostic?.hasData) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                    <Mic className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Phil-IRI Reading Profile, Subskills &amp; Miscue Diagnostics
                    </h3>
                    <p className="text-xs text-slate-500">
                      Stage 1 GST readiness, Stage 2 oral fluency &amp; comprehension domain breakdown
                    </p>
                  </div>
                </div>
                {displayedCombinedLevel && (
                  <span className={`rounded-full border px-3 py-1 text-xs font-bold ${masteryPill[displayedCombinedLevel] || "bg-slate-100 text-slate-700 border-slate-200"}`}>
                    Combined Level: {displayedCombinedLevel}
                  </span>
                )}
              </div>

              {/* Phil-IRI Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MiniStat
                  label="Stage 1 GST"
                  value={data.philIri?.gstScore != null ? `${data.philIri.gstScore}/40` : "—"}
                  sub={data.philIri?.gstStatus || "Unassessed"}
                />
                <MiniStat
                  label="Oral Reading Accuracy"
                  value={displayedOralAccuracy != null ? `${displayedOralAccuracy}%` : "—"}
                  sub={
                    ov?.readingGrowth?.oralAccuracyDelta != null
                      ? `Change: ${ov.readingGrowth.oralAccuracyDelta >= 0 ? `+${ov.readingGrowth.oralAccuracyDelta}%` : `${ov.readingGrowth.oralAccuracyDelta}%`}`
                      : displayedOralLevel || "Oral Reading"
                  }
                />
                <MiniStat
                  label="Reading Speed"
                  value={
                    ov?.readingGrowth?.wpmLatest != null
                      ? `${ov.readingGrowth.wpmLatest} WPM`
                      : data.philIri?.oralReadingWpm != null
                      ? `${data.philIri.oralReadingWpm} WPM`
                      : "—"
                  }
                  sub={
                    ov?.readingGrowth?.wpmDelta != null
                      ? `Change: ${ov.readingGrowth.wpmDelta >= 0 ? `+${ov.readingGrowth.wpmDelta}` : ov.readingGrowth.wpmDelta} WPM`
                      : "Words per minute"
                  }
                />
                <MiniStat
                  label="Comprehension"
                  value={displayedCompScore != null ? `${displayedCompScore}%` : "—"}
                  sub={displayedCompLevel || "Silent Comprehension"}
                />
              </div>

              {growth?.readingDiagnostic?.hasData && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 pt-2">
                  {/* Comprehension Subskill Domains */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
                      Comprehension Subskills (Literal / Inferential / Vocabulary / Critical)
                    </h4>
                    {growth.readingDiagnostic.comprehensionDomains.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No domain-tagged comprehension scores recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {growth.readingDiagnostic.comprehensionDomains.map((d) => (
                          <TopicBarRow
                            key={d.name}
                            metric={d}
                            tone={d.tier === "Strong" ? "emerald" : d.tier === "Developing" ? "amber" : "rose"}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Oral Miscue & Acoustic Pattern */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Cumulative Oral Miscue &amp; Pacing Profile
                      </h4>
                      {growth.readingDiagnostic.dominantMiscue && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                          Top Miscue: {growth.readingDiagnostic.dominantMiscue}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      {Object.entries(growth.readingDiagnostic.miscueTotals).map(([label, val]) => (
                        <div key={label} className="rounded-lg border border-slate-200 bg-white p-2">
                          <p className="text-[10px] text-slate-500 truncate">{label}</p>
                          <p className="text-sm font-extrabold text-slate-900">{val}</p>
                        </div>
                      ))}
                    </div>

                    {growth.readingDiagnostic.sampleMissedWords.length > 0 && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Sample Troublesome Words
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {growth.readingDiagnostic.sampleMissedWords.map((w, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                            >
                              <span className="font-bold">{w.expected}</span>
                              <span className="text-amber-600">&rarr;</span>
                              <span className="italic">{w.spoken}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

        {/* 6. DepEd ARAL Learning Recovery & Growth Tracker (Pre-Test vs Post-Test) */}
        {data.prePostGrowth && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
                    <TrendingUp className="h-4 w-4" />
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    DepEd ARAL Learning Recovery &amp; Growth Tracker
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Measuring student diagnostic baseline score vs learning recovery endline post-test.
                </p>
              </div>

              {data.prePostGrowth.gainDelta != null ? (
                <div
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border ${
                    data.prePostGrowth.gainDelta > 0
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : data.prePostGrowth.gainDelta < 0
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-slate-100 text-slate-700 border-slate-200"
                  }`}
                >
                  {data.prePostGrowth.gainDelta > 0 ? (
                    <TrendingUp className="h-4 w-4 text-emerald-600" />
                  ) : data.prePostGrowth.gainDelta < 0 ? (
                    <TrendingDown className="h-4 w-4 text-rose-600" />
                  ) : (
                    <Minus className="h-4 w-4 text-slate-500" />
                  )}
                  <span>
                    {data.prePostGrowth.gainDelta > 0
                      ? `+${data.prePostGrowth.gainDelta}%`
                      : `${data.prePostGrowth.gainDelta}%`}{" "}
                    Net Recovery Gain
                  </span>
                </div>
              ) : data.prePostGrowth.gainStatus === "pending_post" ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 border border-amber-200">
                  <FileCheck2 className="h-4 w-4 text-amber-600" />
                  Baseline Administered &middot; Awaiting Post-Test
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 border border-slate-200">
                  Diagnostic Pre-Test Pending
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
                  <span className="flex items-center gap-1">
                    <FileCheck2 className="h-3.5 w-3.5 text-amber-600" /> Pre-Test Baseline
                  </span>
                  {data.prePostGrowth.preTestDate && (
                    <span className="text-[10px] text-amber-600/80 font-normal" suppressHydrationWarning>
                      {fmtDate(data.prePostGrowth.preTestDate)}
                    </span>
                  )}
                </div>
                <div className="mt-2 text-2xl font-extrabold text-amber-950">
                  {data.prePostGrowth.baselineScore != null ? `${data.prePostGrowth.baselineScore}%` : "—"}
                </div>
                <p className="mt-0.5 text-[11px] text-amber-700/80">
                  Entry proficiency prior to ARAL remediation
                </p>
              </div>

              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                  <span className="flex items-center gap-1">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> Post-Test Endline
                  </span>
                  {data.prePostGrowth.postTestDate && (
                    <span className="text-[10px] text-emerald-600/80 font-normal" suppressHydrationWarning>
                      {fmtDate(data.prePostGrowth.postTestDate)}
                    </span>
                  )}
                </div>
                <div className="mt-2 text-2xl font-extrabold text-emerald-950">
                  {data.prePostGrowth.postTestScore != null ? `${data.prePostGrowth.postTestScore}%` : "—"}
                </div>
                <p className="mt-0.5 text-[11px] text-emerald-700/80">
                  Proficiency achieved post-intervention
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="text-xs font-semibold text-slate-700">Subject Growth Breakdown</div>
                <div className="mt-2 space-y-1.5">
                  {scopedGrowthSubjects.map((subj) => {
                    const row = data.prePostGrowth?.bySubject?.[subj];
                    return (
                      <div key={subj} className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-600">{subj}:</span>
                        <div className="flex items-center gap-1.5 font-bold">
                          {row?.baseline != null ? (
                            <span className="text-slate-500">{row.baseline}%</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                          <span className="text-slate-400">&rarr;</span>
                          {row?.postTest != null ? (
                            <span className="text-slate-900">{row.postTest}%</span>
                          ) : (
                            <span className="text-slate-400">Pending</span>
                          )}
                          {row?.delta != null && (
                            <span
                              className={`text-[11px] ${
                                row.delta > 0
                                  ? "text-emerald-600"
                                  : row.delta < 0
                                  ? "text-rose-600"
                                  : "text-slate-500"
                              }`}
                            >
                              ({row.delta > 0 ? `+${row.delta}%` : `${row.delta}%`})
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 7. Individual Evaluated Results (Expandable Per-Result Breakdown) */}
        <div className="space-y-6">
          {/* OMR & Online CBT Assessments */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <ClipboardCheck className="h-4 w-4 text-red-800" />
                  {omrLabelPrefix}OMR &amp; Online Assessments ({omrAssessments.length})
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Click &ldquo;Analyze&rdquo; on any result to inspect topic strengths, weaknesses, and item-by-item answers
                </p>
              </div>
            </div>

            {omrAssessments.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-400">
                No {omrLabelPrefix.toLowerCase()}OMR or online assessments recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {omrAssessments.map((a) => {
                  const isOpen = expandedOmrId === a.id;
                  const analysis: IndividualAssessmentAnalysis | undefined = a.analysis;
                  const missedOnly = Boolean(missedOnlyMap[a.id]);
                  const matrixRows = analysis?.itemMatrix
                    ? missedOnly
                      ? analysis.itemMatrix.filter((m) => m.isCorrect === false)
                      : analysis.itemMatrix
                    : [];

                  return (
                    <div key={a.id} className="p-4 sm:px-5 hover:bg-slate-50/40 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {renderCategoryBadge(a.category || a.assessmentCategory, a.title)}
                            <span className="font-bold text-sm text-slate-900">{a.title}</span>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {a.subject}
                            </span>
                            {a.deliveryMode === "online" && (
                              <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                                Online CBT
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-500" suppressHydrationWarning>
                            {fmtDate(a.date)}
                            {a.scoredItems != null && a.totalItems != null
                              ? ` · ${a.scoredItems}/${a.mcTotal || a.totalItems} MC`
                              : ""}
                            {(a.writtenMax ?? 0) > 0
                              ? ` · Written ${a.writtenScore ?? 0}/${a.writtenMax}`
                              : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right mr-1">
                            <p className="text-base font-black text-slate-900">{a.score}%</p>
                            <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${masteryPill[a.mastery] || "bg-slate-100 text-slate-700 border-slate-200"}`}>
                              {a.mastery || "—"}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setViewingSheet({
                                id: a.id,
                                title: a.title,
                                studentName: data.learner?.name,
                                gradeSection: `Grade ${data.learner?.gradeLevel} - ${data.learner?.section}`,
                                score: a.score,
                                masteryLevel: a.mastery,
                                date: a.date,
                                omrSheetUrl: a.omrSheetUrl,
                                detectedAnswers: a.detectedAnswers,
                                answerKeyAnswers: a.answerKeyAnswers,
                                totalItems: a.totalItems ?? undefined,
                                mcTotal: a.mcTotal ?? undefined,
                                scoredItems: a.scoredItems ?? undefined,
                                writtenItems: a.writtenItems,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer no-print"
                          >
                            <Eye className="h-3.5 w-3.5 text-blue-600" />
                            <span>Sheet</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setExpandedOmrId(isOpen ? null : a.id)}
                            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer no-print ${
                              isOpen
                                ? "bg-red-800 text-white"
                                : "border border-red-200 bg-red-50 text-red-800 hover:bg-red-100"
                            }`}
                          >
                            <span>Analyze</span>
                            {isOpen ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isOpen && analysis && (
                        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-4">
                          <p className="text-xs font-semibold text-slate-700">
                            {analysis.summaryText}
                          </p>

                          {/* Per-Result Topic / Subskill Breakdown */}
                          {analysis.topicBreakdown.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {analysis.topicBreakdown.map((t) => (
                                <SubskillChipRow key={t.name} item={t} />
                              ))}
                            </div>
                          )}

                          {/* Difficulty & Selection Breakdown */}
                          {(analysis.difficultyBreakdown.length > 0 ||
                            analysis.selectionBreakdown.length > 0) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {analysis.difficultyBreakdown.length > 0 && (
                                <div className="rounded-lg border border-slate-200 bg-white p-3">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                                    By Difficulty
                                  </p>
                                  <div className="grid grid-cols-3 gap-2 text-center">
                                    {analysis.difficultyBreakdown.map((d) => (
                                      <div key={d.difficulty} className="rounded bg-slate-50 p-1.5">
                                        <p className="text-[10px] text-slate-500">{d.difficulty}</p>
                                        <p className="text-xs font-extrabold text-slate-900">{d.score}%</p>
                                        <p className="text-[10px] text-slate-400">
                                          {d.correct}/{d.total}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {analysis.selectionBreakdown.length > 0 && (
                                <div className="rounded-lg border border-slate-200 bg-white p-3">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                                    By Part / Selection
                                  </p>
                                  <div className="space-y-1.5">
                                    {analysis.selectionBreakdown.map((sec) => (
                                      <div key={sec.name} className="flex items-center justify-between text-xs">
                                        <span className="truncate pr-2 text-slate-700 font-medium">{sec.name}</span>
                                        <span className={`font-bold ${sec.score >= 75 ? "text-emerald-700" : sec.score >= 50 ? "text-amber-700" : "text-rose-700"}`}>
                                          {sec.correct}/{sec.total} ({sec.score}%)
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Item-by-Item Diagnostic Matrix */}
                          {analysis.itemMatrix.length > 0 && (
                            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                  Item-by-Item Breakdown ({matrixRows.length} shown)
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMissedOnlyMap((prev) => ({
                                      ...prev,
                                      [a.id]: !missedOnly,
                                    }))
                                  }
                                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                                    missedOnly
                                      ? "border-rose-300 bg-rose-50 text-rose-800"
                                      : "border-slate-200 bg-white text-slate-600"
                                  }`}
                                >
                                  {missedOnly ? "Showing Missed Only" : "Show Missed Only"}
                                </button>
                              </div>
                              <div className="max-h-60 overflow-y-auto">
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-slate-50/70 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-100">
                                    <tr>
                                      <th className="px-3 py-2">Item</th>
                                      <th className="px-3 py-2">Topic / Domain</th>
                                      <th className="px-3 py-2">Diff</th>
                                      <th className="px-3 py-2 text-center">Student</th>
                                      <th className="px-3 py-2 text-center">Key</th>
                                      <th className="px-3 py-2 text-center">Result</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {matrixRows.map((item) => (
                                      <tr key={item.itemNumber} className={item.isCorrect === false ? "bg-rose-50/30" : ""}>
                                        <td className="px-3 py-1.5 font-mono font-bold text-slate-700">
                                          #{item.itemNumber}
                                        </td>
                                        <td className="px-3 py-1.5 text-slate-700 max-w-[200px] truncate" title={item.prompt}>
                                          {item.topic}
                                        </td>
                                        <td className="px-3 py-1.5 text-slate-500">{item.difficulty}</td>
                                        <td className="px-3 py-1.5 text-center font-mono font-bold text-slate-800">
                                          {item.studentAnswer}
                                        </td>
                                        <td className="px-3 py-1.5 text-center font-mono text-slate-600">
                                          {item.correctAnswer}
                                        </td>
                                        <td className="px-3 py-1.5 text-center">
                                          {item.isCorrect === true ? (
                                            <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                              Correct
                                            </span>
                                          ) : item.isCorrect === false ? (
                                            <span className="inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                                              Missed
                                            </span>
                                          ) : (
                                            <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                              Pending
                                            </span>
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Oral Reading Fluency & Silent Comprehension (Reading Scope) */}
          {showReadingAssessments && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Oral Reading Fluency History */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Mic className="h-4 w-4 text-blue-600" />
                    Oral Reading Fluency Sessions ({readingAssessments.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Click a session to inspect fluency strengths, miscues, and pacing
                  </p>
                </div>

                {readingAssessments.length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-slate-400">
                    No oral reading fluency assessments yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {readingAssessments.map((r) => {
                      const isOpen = expandedReadingId === r.id;
                      const analysis: IndividualAssessmentAnalysis | undefined = r.analysis;
                      return (
                        <div key={r.id} className="p-4">
                          <button
                            type="button"
                            onClick={() => setExpandedReadingId(isOpen ? null : r.id)}
                            className="flex w-full items-center justify-between text-left gap-3 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">{r.title}</p>
                              <p className="text-xs text-slate-500 mt-0.5" suppressHydrationWarning>
                                {fmtDate(r.date)} &bull; {r.fluency} WPM &bull; Pauses: {r.pauses}
                              </p>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <div className="text-right">
                                <p className="text-sm font-extrabold text-slate-900">{r.accuracy}</p>
                                {r.masteryLevel && (
                                  <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${masteryPill[r.combinedLevel || r.masteryLevel] || "bg-slate-100 text-slate-700 border-slate-200"}`}>
                                    {r.combinedLevel || r.masteryLevel}
                                  </span>
                                )}
                              </div>
                              {isOpen ? (
                                <ChevronUp className="h-4 w-4 text-slate-400" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-slate-400" />
                              )}
                            </div>
                          </button>

                          {isOpen && analysis && (
                            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
                              <p className="text-xs font-semibold text-slate-700">{analysis.summaryText}</p>
                              <div className="grid grid-cols-1 gap-2">
                                {analysis.topicBreakdown.map((t) => (
                                  <SubskillChipRow key={t.name} item={t} />
                                ))}
                              </div>
                              {analysis.readingInsights?.sampleErrors &&
                                analysis.readingInsights.sampleErrors.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {analysis.readingInsights.sampleErrors.map((err, idx) => (
                                      <span
                                        key={idx}
                                        className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] text-amber-900"
                                      >
                                        {err.type}: <strong>{err.expected}</strong> &rarr; {err.spoken}
                                      </span>
                                    ))}
                                  </div>
                                )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Silent Reading Comprehension History */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <BookOpen className="h-4 w-4 text-emerald-600" />
                    Comprehension Assessments ({comprehensionAssessments.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Click a session to inspect Literal, Inferential, Vocabulary &amp; Critical mastery
                  </p>
                </div>

                {comprehensionAssessments.length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-slate-400">
                    No comprehension assessments yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {comprehensionAssessments.map((c) => {
                      const isOpen = expandedCompId === c.id;
                      const analysis: IndividualAssessmentAnalysis | undefined = c.analysis;
                      return (
                        <div key={c.id} className="p-4">
                          <button
                            type="button"
                            onClick={() => setExpandedCompId(isOpen ? null : c.id)}
                            className="flex w-full items-center justify-between text-left gap-3 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">{c.passage}</p>
                              <p className="text-xs text-slate-500 mt-0.5" suppressHydrationWarning>
                                {fmtDate(c.date)}
                                {c.wpm ? ` · ${c.wpm} WPM` : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <div className="text-right">
                                <p className="text-sm font-extrabold text-slate-900">{c.score}%</p>
                                {c.mastery && (
                                  <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${masteryPill[c.mastery] || "bg-slate-100 text-slate-700 border-slate-200"}`}>
                                    {c.mastery}
                                  </span>
                                )}
                              </div>
                              {isOpen ? (
                                <ChevronUp className="h-4 w-4 text-slate-400" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-slate-400" />
                              )}
                            </div>
                          </button>

                          {isOpen && analysis && (
                            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                              <p className="text-xs font-semibold text-slate-700">{analysis.summaryText}</p>
                              <div className="grid grid-cols-1 gap-2">
                                {analysis.topicBreakdown.map((t) => (
                                  <SubskillChipRow key={t.name} item={t} />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ARAL Interventions & Classwork Ledger */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Award className="h-4 w-4 text-amber-600" />
                ARAL Remedial Interventions &amp; Tasks ({interventions.length})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Assigned activities, submission status, grades, and teacher feedback
              </p>
            </div>

            {interventions.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-400">
                No ARAL interventions assigned for this subject scope yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Task Title</th>
                      <th className="px-4 py-3">Target Focus</th>
                      <th className="px-4 py-3">Assigned</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Score</th>
                      <th className="px-5 py-3">Teacher Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {interventions.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          {inv.title}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {inv.weakness || inv.subject || inv.category || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap" suppressHydrationWarning>
                          {fmtDate(inv.assignedDate)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                              inv.status === "Completed" || inv.status === "Reviewed"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : inv.status === "Submitted"
                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                : inv.status === "In Progress"
                                ? "border-blue-200 bg-blue-50 text-blue-700"
                                : "border-slate-200 bg-slate-100 text-slate-600"
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-800">
                          {inv.gradeScore !== null && inv.gradeScore !== undefined
                            ? `${inv.gradeScore} / ${inv.maxPoints ?? 100}`
                            : "—"}
                        </td>
                        <td className="px-5 py-3 text-slate-600 max-w-xs truncate" title={inv.teacherRemarks || ""}>
                          {inv.teacherRemarks || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer Copyright */}
        <footer
          suppressHydrationWarning
          className="border-t border-slate-200/80 pt-5 pb-2 text-center text-xs text-slate-400"
        >
          &copy; {new Date().getFullYear()} AralSync &mdash; Learning Recovery Analytics. All rights reserved.
        </footer>
      </div>

      {/* OMR Sheet Viewer Modal */}
      <OMRSheetViewerModal
        isOpen={Boolean(viewingSheet)}
        onClose={() => setViewingSheet(null)}
        assessment={viewingSheet}
      />
    </main>
  );
}

/* ──── Subcomponents ──── */

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-800 truncate" title={value}>
        {value}
      </p>
    </div>
  );
}

function MiniStat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-black text-slate-900">{value}</p>
      <p className="text-[11px] text-slate-500 truncate">{sub}</p>
    </div>
  );
}

function TopicBarRow({
  metric,
  tone,
}: {
  metric: AggregatedTopicMetric;
  tone: "emerald" | "amber" | "rose";
}) {
  const barColor =
    tone === "emerald"
      ? "bg-emerald-500"
      : tone === "amber"
      ? "bg-amber-500"
      : "bg-rose-500";
  const badgeCls =
    tone === "emerald"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : tone === "amber"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-rose-50 text-rose-700 border-rose-200";

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
        <div className="min-w-0 flex items-center gap-1.5">
          <span className="font-semibold text-slate-800 truncate">{metric.name}</span>
          {metric.total > 0 && metric.category !== "fluency" && (
            <span className="text-[10px] text-slate-400 font-mono shrink-0">
              ({metric.correct}/{metric.total})
            </span>
          )}
          {metric.trendDelta != null && metric.trendDelta !== 0 && (
            <span
              className={`text-[10px] font-bold shrink-0 ${
                metric.trendDelta > 0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {metric.trendDelta > 0 ? `+${metric.trendDelta}%` : `${metric.trendDelta}%`}
            </span>
          )}
        </div>
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${badgeCls}`}>
          {metric.score}%
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${barColor} transition-all duration-500`}
          style={{ width: `${Math.min(100, Math.max(0, metric.score))}%` }}
        />
      </div>
    </div>
  );
}

function SubskillChipRow({ item }: { item: SubskillBreakdownItem }) {
  const cls =
    item.tier === "Strong"
      ? "border-emerald-200 bg-white text-emerald-800"
      : item.tier === "Developing"
      ? "border-amber-200 bg-white text-amber-800"
      : "border-rose-200 bg-white text-rose-800";
  const bar =
    item.tier === "Strong"
      ? "bg-emerald-500"
      : item.tier === "Developing"
      ? "bg-amber-500"
      : "bg-rose-500";

  return (
    <div className={`rounded-lg border p-2.5 ${cls}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-800 truncate">{item.name}</span>
        <span className="font-extrabold shrink-0">
          {item.score}%
          {item.total > 0 && item.category !== "fluency" ? ` (${item.correct}/${item.total})` : ""}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.min(100, item.score)}%` }} />
      </div>
    </div>
  );
}
