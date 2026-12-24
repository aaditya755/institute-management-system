"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { calculateGrade, formatDate } from "@/lib/utils";

type ExamOption = {
  id: string;
  name: string;
  date: string;
  totalMarks: number;
  batch: {
    id: string;
    name: string;
  };
};

type StudentRow = {
  id: string;
  rollNo: string;
  user: {
    name: string;
  };
};

type ExistingResult = {
  studentId: string;
  marksObtained: number;
  remarks: string | null;
  grade: string;
};

type ResultDraft = {
  studentId: string;
  /** Empty until marks are entered. */
  marksObtained: number | "";
  remarks: string;
};

export default function AdminResultsPage({ searchParams }: { searchParams?: { examId?: string } }) {
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [selectedExamId, setSelectedExamId] = useState(searchParams?.examId ?? "");
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, ResultDraft>>({});
  const [loading, setLoading] = useState(false);

  const selectedExam = useMemo(
    () => exams.find((exam) => exam.id === selectedExamId),
    [exams, selectedExamId],
  );

  useEffect(() => {
    const loadExams = async () => {
      try {
        const data = await apiRequest<{ exams?: ExamOption[] }>("/api/exams");
        setExams(data.exams ?? []);
      } catch {
        toast.error("✗ Unable to load exams");
      }
    };

    void loadExams();
  }, []);

  useEffect(() => {
    if (!selectedExam) {
      setStudents([]);
      setDrafts({});
      return;
    }

    const loadContext = async () => {
      setLoading(true);
      try {
        const [batchData, resultData] = await Promise.all([
          apiRequest<{ batch?: { students: StudentRow[] } }>(`/api/batches/${selectedExam.batch.id}`),
          apiRequest<{ results?: ExistingResult[] }>(`/api/results?examId=${selectedExam.id}`),
        ]);

        const nextStudents = batchData.batch?.students ?? [];
        const existing = resultData.results ?? [];

        const nextDrafts = nextStudents.reduce<Record<string, ResultDraft>>((accumulator, student) => {
          const matched = existing.find((result) => result.studentId === student.id);
          accumulator[student.id] = {
            studentId: student.id,
            marksObtained: matched?.marksObtained ?? "",
            remarks: matched?.remarks ?? "",
          };
          return accumulator;
        }, {});

        setStudents(nextStudents);
        setDrafts(nextDrafts);
      } catch {
        toast.error("✗ Unable to load exam details");
      } finally {
        setLoading(false);
      }
    };

    void loadContext();
  }, [selectedExam]);

  const saveResults = async () => {
    if (!selectedExam) return;

    try {
      await apiRequest("/api/results", {
        method: "POST",
        body: {
          examId: selectedExam.id,
          results: Object.values(drafts).filter((draft) => draft.marksObtained !== ""),
        },
      });

      toast.success("✓ Results saved");
    } catch (error) {
      toast.error(`✗ ${errorMessage(error)}`);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-outfit text-3xl font-semibold text-white">Enter Results</h1>
        <p className="mt-1 text-sm text-brand-muted">Select an exam, enter marks, and auto-calculate grades.</p>
      </div>

      <div className="premium-card rounded-3xl p-6">
        <div className="space-y-2">
          <label htmlFor="examId" className="text-sm font-medium text-white">
            Select Exam
          </label>
          <select
            id="examId"
            value={selectedExamId}
            onChange={(event) => setSelectedExamId(event.target.value)}
            className="h-11 w-full rounded-xl border border-brand-border bg-brand-dark px-3 text-sm text-white outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/40"
          >
            <option value="">Choose an exam</option>
            {exams.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.name} · {exam.batch.name} · {exam.totalMarks} marks
              </option>
            ))}
          </select>
        </div>

        {selectedExam ? (
          <div className="mt-4 rounded-2xl border border-brand-border bg-white/[0.02] p-4 text-sm text-brand-muted">
            {selectedExam.batch.name} · {selectedExam.totalMarks} marks · {formatDate(selectedExam.date)}
          </div>
        ) : null}
      </div>

      {selectedExam ? (
        <div className="premium-card rounded-3xl p-6">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="h-14 animate-pulse rounded-2xl bg-white/5" />
              ))}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b border-brand-border text-brand-muted">
                    <tr>
                      <th className="px-3 py-3">#</th>
                      <th className="px-3 py-3">Student Name</th>
                      <th className="px-3 py-3">Roll No</th>
                      <th className="px-3 py-3">Marks</th>
                      <th className="px-3 py-3">Grade</th>
                      <th className="px-3 py-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student, index) => {
                      const draft = drafts[student.id] ?? {
                        studentId: student.id,
                        marksObtained: "" as const,
                        remarks: "",
                      };
                      const grade = draft.marksObtained === "" ? "-" : calculateGrade(draft.marksObtained, selectedExam.totalMarks);

                      return (
                        <tr key={student.id} className="border-b border-brand-border/60 hover:bg-[#16162A]">
                          <td className="px-3 py-3 text-brand-muted">{index + 1}</td>
                          <td className="px-3 py-3 text-white">{student.user.name}</td>
                          <td className="px-3 py-3 text-brand-muted">{student.rollNo}</td>
                          <td className="px-3 py-3">
                            <input
                              type="number"
                              min={0}
                              max={selectedExam.totalMarks}
                              value={draft.marksObtained}
                              onChange={(event) =>
                                setDrafts((current) => ({
                                  ...current,
                                  [student.id]: {
                                    ...draft,
                                    marksObtained: event.target.value === "" ? "" : Number(event.target.value),
                                  },
                                }))
                              }
                              className="h-10 w-24 rounded-xl border border-brand-border bg-brand-dark px-3 text-white outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/40"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-2.5 py-1 text-xs text-violet-300">
                              {grade}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <input
                              type="text"
                              value={draft.remarks}
                              onChange={(event) =>
                                setDrafts((current) => ({
                                  ...current,
                                  [student.id]: {
                                    ...draft,
                                    remarks: event.target.value,
                                  },
                                }))
                              }
                              className="h-10 w-full min-w-44 rounded-xl border border-brand-border bg-brand-dark px-3 text-white outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/40"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={saveResults}
                  className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 active:scale-95"
                >
                  Save All Results
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
