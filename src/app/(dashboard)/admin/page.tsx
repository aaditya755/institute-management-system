import { Activity, GraduationCap, TrendingUp, Users } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { getDashboardStats } from "@/lib/dashboard";
import { daysUntil } from "@/lib/dates";
import { formatCurrency, formatDate } from "@/lib/utils";

function getTrend(current: number, previous: number) {
  if (previous === 0) return "No data for last month";
  const change = ((current - previous) / previous) * 100;
  return `${change >= 0 ? "+" : ""}${change.toFixed(1)}% vs last month`;
}

function ChartBar({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  const height = max === 0 ? 12 : Math.max(12, (value / max) * 140);

  return (
    <div className="flex flex-1 flex-col items-center gap-3">
      <div className="flex h-40 items-end">
        <div
          className="w-10 rounded-t-2xl bg-violet-600/80 shadow-[0_0_24px_rgba(124,58,237,0.35)] transition hover:bg-violet-500"
          style={{ height }}
          aria-label={`${label} collected ${value}`}
        />
      </div>
      <div className="text-center">
        <div className="font-mono text-sm text-white">{formatCurrency(value)}</div>
        <div className="text-xs text-brand-muted">{label}</div>
      </div>
    </div>
  );
}

function AttendanceTrend({
  data,
}: {
  data: Array<{ date: string; percentage: number }>;
}) {
  const points = data
    .map((item, index) => {
      const x = (index / Math.max(data.length - 1, 1)) * 100;
      const y = 100 - item.percentage;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="rounded-2xl border border-brand-border bg-[#0E0E18] p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-outfit text-lg font-semibold text-white">Attendance Trend</h3>
          <p className="text-sm text-brand-muted">Last 30 days across all batches</p>
        </div>
        <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs text-violet-300">
          Live
        </span>
      </div>
      <svg viewBox="0 0 100 100" className="h-52 w-full" preserveAspectRatio="none" aria-label="Attendance trend line">
        <defs>
          <linearGradient id="attendanceArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(124,58,237,0.35)" />
            <stop offset="100%" stopColor="rgba(124,58,237,0)" />
          </linearGradient>
        </defs>
        <polyline
          fill="none"
          stroke="#7C3AED"
          strokeWidth="2"
          points={points}
          vectorEffect="non-scaling-stroke"
        />
        <polygon fill="url(#attendanceArea)" points={`0,100 ${points} 100,100`} />
      </svg>
      <div className="mt-3 grid grid-cols-5 gap-2 text-xs text-brand-muted md:grid-cols-6">
        {data.slice(-6).map((item) => (
          <div key={item.date} className="rounded-xl border border-white/5 bg-white/[0.02] px-2 py-2 text-center">
            <div>{formatDate(item.date).slice(0, 6)}</div>
            <div className="mt-1 font-mono text-white">{item.percentage.toFixed(0)}%</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function AdminDashboardPage() {
  await requireRole("ADMIN");
  const stats = await getDashboardStats();

  const statCards = [
    {
      title: "Total Students",
      value: stats.totalStudents.toString(),
      icon: Users,
      tint: "text-violet-300 bg-violet-500/10",
      trend: `${stats.newStudents} joined this month`,
    },
    {
      title: "Active Faculty",
      value: stats.totalFaculty.toString(),
      icon: GraduationCap,
      tint: "text-amber-300 bg-amber-500/10",
      trend: `${stats.newFaculty} joined this month`,
    },
    {
      title: "Revenue (Month)",
      value: formatCurrency(stats.monthlyRevenue),
      icon: TrendingUp,
      tint: "text-emerald-300 bg-emerald-500/10",
      trend: getTrend(stats.monthlyRevenue, stats.previousRevenue),
    },
    {
      title: "Avg Attendance",
      value: `${stats.avgAttendance.toFixed(1)}%`,
      icon: Activity,
      tint: "text-violet-300 bg-violet-500/10",
      trend: getTrend(stats.avgAttendance, stats.previousAttendance),
    },
  ];

  const feeMax = Math.max(...stats.monthlyFeeData.map((item) => item.amount), 1);

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <article key={card.title} className={`premium-card fade-up fade-up-${index + 1} rounded-3xl p-5`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-brand-muted">{card.title}</p>
                  <p className="stat-number gradient-text mt-4">{card.value}</p>
                </div>
                <div className={`rounded-2xl p-3 ${card.tint}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-5 text-xs text-brand-muted">{card.trend}</p>
            </article>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="premium-card fade-up fade-up-5 top-accent-border rounded-3xl p-6 xl:col-span-3">
          <div className="mb-6">
            <h2 className="font-outfit text-xl font-semibold text-white">Fee Collection</h2>
            <p className="text-sm text-brand-muted">Collections from the last six months</p>
          </div>
          <div className="flex min-h-[240px] items-end gap-3">
            {stats.monthlyFeeData.map((item) => (
              <ChartBar key={item.month} label={item.month} value={item.amount} max={feeMax} />
            ))}
          </div>
        </div>

        <div className="fade-up fade-up-5 xl:col-span-2">
          <AttendanceTrend data={stats.attendanceTrend} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="premium-card rounded-3xl p-6">
          <div className="mb-5">
            <h2 className="font-outfit text-xl font-semibold text-white">Recent Enrollments</h2>
            <p className="text-sm text-brand-muted">Latest students who joined Milestone Coaches</p>
          </div>
          <div className="space-y-3">
            {stats.recentEnrollments.map((student) => (
              <div key={student.id} className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-3">
                <div>
                  <p className="font-medium text-white">{student.name}</p>
                  <p className="text-sm text-brand-muted">{student.batch}</p>
                </div>
                <span className="text-sm text-brand-muted">{formatDate(student.enrolledAt)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="premium-card rounded-3xl p-6">
          <div className="mb-5">
            <h2 className="font-outfit text-xl font-semibold text-white">Fee Dues</h2>
            <p className="text-sm text-brand-muted">Most urgent overdue fee installments</p>
          </div>
          <div className="space-y-3">
            {stats.topDues.map((fee) => {
              const overdueDays = -daysUntil(fee.dueDate);

              return (
                <div key={fee.id} className="flex items-center justify-between rounded-2xl border border-red-500/10 bg-red-500/[0.03] px-4 py-3">
                  <div>
                    <p className="font-medium text-white">{fee.studentName}</p>
                    <p className="text-sm text-brand-muted">{formatCurrency(fee.amount)}</p>
                  </div>
                  <span className="text-sm text-red-400">{overdueDays} days overdue</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
