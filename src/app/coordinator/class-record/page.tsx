"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import PrincipalHeader from "@/components/PrincipalHeader";
import ClassRecordMatrix from "@/components/ClassRecordMatrix";

function CoordinatorClassRecordContent() {
  const searchParams = useSearchParams();
  const initialGrade = searchParams.get("grade") || "7";
  const initialSection = searchParams.get("section") || "";
  const initialSubject = searchParams.get("subject") || "Reading";

  return (
    <ClassRecordMatrix
      userRole="coordinator"
      initialGrade={initialGrade}
      initialSection={initialSection}
      initialSubject={initialSubject}
    />
  );
}

export default function CoordinatorClassRecordPage() {
  return (
    <>
      <PrincipalHeader title="ARAL Program e-Class Record Matrix" />

      <main className="flex-1 overflow-y-auto bg-slate-50 p-6 sm:p-8 space-y-6">
        {/* Header Title Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 md:text-2xl">
              e-Class Record &amp; Submission Matrix
            </h1>
            <p className="mt-1 text-xs text-slate-500 md:text-sm">
              Cross-subject grading ledger and diagnostic tracking across all Junior High School cohorts under RA 12028.
            </p>
          </div>
        </div>

        {/* Matrix Component */}
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500">
              Loading e-Class Record Matrix...
            </div>
          }
        >
          <CoordinatorClassRecordContent />
        </Suspense>
      </main>
    </>
  );
}
