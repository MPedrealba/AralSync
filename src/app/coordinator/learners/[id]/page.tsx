"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import PrincipalHeader from "@/components/PrincipalHeader";
import LearnerProfileView, { type LearnerProfileData } from "@/components/LearnerProfileView";
import { ArrowLeft } from "lucide-react";
import { parseJsonResponse } from "@/lib/safeFetch";

function CoordinatorLearnerProfileContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const learnerId = params.id as string;

  const from = searchParams.get("from");
  const returnGrade = searchParams.get("grade") || "";
  const returnSection = searchParams.get("section") || "";
  const initialSubjectParam = searchParams.get("subject") || "All";

  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubjectParam || "All");
  const [data, setData] = useState<LearnerProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const qs = new URLSearchParams();
        if (subjectFilter) qs.set("subject", subjectFilter);
        const res = await fetch(`/api/coordinator/learners/${learnerId}?${qs.toString()}`);
        const json = await parseJsonResponse(res);
        if (cancelled) return;
        if (json.success) {
          setData(json.data);
          setError("");
        } else {
          setError(json.error || "Learner not found.");
        }
      } catch {
        if (!cancelled) setError("Failed to load learner profile.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [learnerId, subjectFilter]);

  const handleSubjectChange = (nextSubject: string) => {
    setLoading(true);
    setSubjectFilter(nextSubject);
  };

  let backHref = "/coordinator/learner-records";
  let backLabel = "Back to Learner Records";
  if (from === "matrix") {
    const matrixParams = new URLSearchParams();
    if (returnGrade) matrixParams.set("grade", returnGrade);
    if (returnSection) matrixParams.set("section", returnSection);
    if (initialSubjectParam) matrixParams.set("subject", initialSubjectParam);
    const qs = matrixParams.toString();
    backHref = `/coordinator/class-record${qs ? `?${qs}` : ""}`;
    backLabel = "Back to e-Class Record Matrix";
  }

  if (loading) {
    return (
      <>
        <PrincipalHeader title="Learner Growth & Profile" />
        <main className="flex h-[70vh] items-center justify-center bg-slate-50">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-red-800"></div>
        </main>
      </>
    );
  }

  if (error || !data) {
    return (
      <>
        <PrincipalHeader title="Learner Growth & Profile" />
        <main className="p-8 text-center text-sm font-medium text-red-600 bg-slate-50 h-[70vh]">
          {error || "Learner not found."}
          <div className="mt-4">
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 text-sm font-semibold text-red-800 hover:text-red-900"
            >
              <ArrowLeft className="h-4 w-4" />
              {backLabel}
            </Link>
          </div>
        </main>
      </>
    );
  }

  const effectiveSubject: string = data.activeSubjectScope || subjectFilter || "All";
  const isReadingScope = ["Reading", "English", "Filipino"].includes(effectiveSubject);
  const omrLabelPrefix =
    effectiveSubject === "All" ? "" : isReadingScope ? "Reading & GST " : `${effectiveSubject} `;
  const showReadingAssessments = isReadingScope || effectiveSubject === "All";
  const scopedGrowthSubjects =
    data.prePostGrowth?.bySubject && Object.keys(data.prePostGrowth.bySubject).length > 0
      ? Object.keys(data.prePostGrowth.bySubject)
      : isReadingScope
      ? ["Reading"]
      : effectiveSubject === "Math"
      ? ["Math"]
      : effectiveSubject === "Science"
      ? ["Science"]
      : ["Math", "Reading", "Science"];

  return (
    <>
      <PrincipalHeader title="Learner Growth & Profile" />
      <LearnerProfileView
        data={data}
        scopedGrowthSubjects={scopedGrowthSubjects}
        omrLabelPrefix={omrLabelPrefix}
        showReadingAssessments={showReadingAssessments}
        backHref={backHref}
        backLabel={backLabel}
        userRole="coordinator"
        activeSubjectFilter={effectiveSubject}
        onSubjectFilterChange={handleSubjectChange}
      />
    </>
  );
}

export default function CoordinatorLearnerViewPage() {
  return (
    <Suspense
      fallback={
        <>
          <PrincipalHeader title="Learner Growth & Profile" />
          <main className="flex h-[70vh] items-center justify-center bg-slate-50">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-red-800"></div>
          </main>
        </>
      }
    >
      <CoordinatorLearnerProfileContent />
    </Suspense>
  );
}
