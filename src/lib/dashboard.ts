import { addDays, relativeMonth, today, toDateKey } from "@/lib/dates";
import { collectedBetween, feeBalance } from "@/lib/fees";
import prisma from "@/lib/prisma";

const TREND_DAYS = 30;

function presentShare(records: Array<{ status: string }>) {
  if (records.length === 0) return null;
  return (records.filter((record) => record.status === "PRESENT").length / records.length) * 100;
}

export async function getDashboardStats() {
  const thisMonth = relativeMonth();
  const lastMonth = relativeMonth(-1);
  const trendStart = addDays(today(), 1 - TREND_DAYS);
  const attendanceStart = trendStart < lastMonth.start ? trendStart : lastMonth.start;

  const [
    totalStudents,
    newStudents,
    totalFaculty,
    newFaculty,
    totalBatches,
    attendance,
    recentEnrollments,
    overdueFees,
    monthlyFeeData,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.student.count({ where: { enrolledAt: { gte: thisMonth.start } } }),
    prisma.faculty.count(),
    prisma.faculty.count({ where: { joinedAt: { gte: thisMonth.start } } }),
    prisma.batch.count(),
    prisma.attendance.findMany({
      where: { date: { gte: attendanceStart } },
      select: { date: true, status: true },
    }),
    prisma.student.findMany({
      take: 5,
      orderBy: { enrolledAt: "desc" },
      select: {
        id: true,
        enrolledAt: true,
        user: { select: { name: true } },
        batch: { select: { name: true } },
      },
    }),
    prisma.fee.findMany({
      where: { status: { in: ["UNPAID", "PARTIAL"] }, dueDate: { lt: today() } },
      take: 5,
      orderBy: { dueDate: "asc" },
      include: { payments: true, student: { select: { user: { select: { name: true } } } } },
    }),
    Promise.all(
      Array.from({ length: 6 }, async (_, index) => {
        const { start, end, label } = relativeMonth(index - 5);
        return { month: label, amount: await collectedBetween(start, end) };
      }),
    ),
  ]);

  const byDay = new Map<string, Array<{ status: string }>>();
  for (const record of attendance) {
    const key = toDateKey(record.date);
    byDay.set(key, [...(byDay.get(key) ?? []), record]);
  }
  // Days with no class are left out, otherwise they would look like 0% attendance.
  const attendanceTrend = Array.from({ length: TREND_DAYS }, (_, index) => toDateKey(addDays(trendStart, index)))
    .map((date) => ({ date, percentage: presentShare(byDay.get(date) ?? []) }))
    .filter((item): item is { date: string; percentage: number } => item.percentage !== null);

  return {
    totalStudents,
    newStudents,
    totalFaculty,
    newFaculty,
    totalBatches,
    monthlyRevenue: monthlyFeeData[5].amount,
    previousRevenue: monthlyFeeData[4].amount,
    avgAttendance: presentShare(attendance.filter((record) => record.date >= thisMonth.start)) ?? 0,
    previousAttendance:
      presentShare(
        attendance.filter((record) => record.date >= lastMonth.start && record.date < lastMonth.end),
      ) ?? 0,
    recentEnrollments: recentEnrollments.map((student) => ({
      id: student.id,
      name: student.user.name,
      batch: student.batch.name,
      enrolledAt: student.enrolledAt,
    })),
    topDues: overdueFees.map((fee) => ({
      id: fee.id,
      studentName: fee.student.user.name,
      amount: feeBalance(fee),
      dueDate: fee.dueDate,
    })),
    monthlyFeeData,
    attendanceTrend,
  };
}
