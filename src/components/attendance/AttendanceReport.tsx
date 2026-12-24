"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { toDateKey } from "@/lib/dates";

type ReportRow = {
  studentId: string;
  name: string;
  rollNo: string;
  present: number;
  absent: number;
  late: number;
  total: number;
  percentage: number;
};

type AttendanceReportProps = {
  batchId: string;
  batchName: string;
  /** Changes after attendance is saved, so the report loads again. */
  version: number;
};

export default function AttendanceReport({ batchId, batchName, version }: AttendanceReportProps) {
  const [month, setMonth] = useState(toDateKey().slice(0, 7));
  const [rows, setRows] = useState<ReportRow[]>([]);

  useEffect(() => {
    if (!month) return;
    let cancelled = false;
    const [year, monthNumber] = month.split("-").map(Number);

    apiRequest<{ report: ReportRow[] }>(`/api/attendance/report?batchId=${batchId}&month=${monthNumber}&year=${year}`)
      .then((data) => {
        if (!cancelled) setRows(data.report);
      })
      .catch((error) => {
        if (!cancelled) toast.error(`✗ ${errorMessage(error)}`);
      });
    return () => {
      cancelled = true;
    };
  }, [batchId, month, version]);

  return (
    <div className="premium-card rounded-3xl p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-outfit text-xl font-semibold text-white">Monthly Report</h2>
          <p className="text-sm text-brand-muted">Attendance totals for {batchName}</p>
        </div>
        <input
          type="month"
          aria-label="Report month"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
          className="h-11 rounded-xl border border-brand-border bg-brand-dark px-3 text-sm text-white outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/40"
        />
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-brand-border text-brand-muted">
            <tr>
              <th className="px-3 py-3">Student</th>
              <th className="px-3 py-3">Roll No</th>
              <th className="px-3 py-3">Present</th>
              <th className="px-3 py-3">Late</th>
              <th className="px-3 py-3">Absent</th>
              <th className="px-3 py-3">Attendance</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.studentId} className="border-b border-brand-border/60 hover:bg-[#16162A]">
                <td className="px-3 py-3 text-white">{row.name}</td>
                <td className="px-3 py-3 text-brand-muted">{row.rollNo}</td>
                <td className="px-3 py-3 text-emerald-400">{row.present}</td>
                <td className="px-3 py-3 text-amber-400">{row.late}</td>
                <td className="px-3 py-3 text-red-400">{row.absent}</td>
                <td className="px-3 py-3 text-white">{row.total === 0 ? "No classes" : `${row.percentage.toFixed(0)}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
