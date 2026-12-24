import { NextResponse } from "next/server";
import { facultyExams } from "@/lib/access";
import { requireUser, route } from "@/lib/api";
import { addDays, daysUntil, today, todayWeekDay, toDateKey } from "@/lib/dates";
import { feeBalance } from "@/lib/fees";
import prisma from "@/lib/prisma";
import { formatCurrency, formatDate, formatTime } from "@/lib/utils";

type Notification = { id: string; title: string; detail: string; href: string };

const OPEN_FEE = { status: { in: ["UNPAID" as const, "PARTIAL" as const] } };
const MAX_ITEMS = 10;

async function forAdmin(): Promise<Notification[]> {
  const [overdue, exams] = await Promise.all([
    prisma.fee.findMany({
      where: { ...OPEN_FEE, dueDate: { lt: today() } },
      include: { payments: true, student: { select: { user: { select: { name: true } } } } },
      orderBy: { dueDate: "asc" },
      take: 6,
    }),
    prisma.exam.findMany({
      where: { date: { lt: today() }, results: { none: {} } },
      orderBy: { date: "desc" },
      take: 4,
    }),
  ]);
  return [
    ...overdue.map((fee) => ({
      id: `fee-${fee.id}-${feeBalance(fee)}`,
      title: `Fee overdue: ${fee.student.user.name}`,
      detail: `${formatCurrency(feeBalance(fee))} was due ${formatDate(fee.dueDate)}`,
      href: "/admin/fees?tab=overdue",
    })),
    ...exams.map((exam) => ({
      id: `exam-${exam.id}`,
      title: `Results pending: ${exam.name}`,
      detail: `Held on ${formatDate(exam.date)}`,
      href: `/admin/results?examId=${exam.id}`,
    })),
  ];
}

async function forFaculty(userId: string): Promise<Notification[]> {
  const [classes, marked, exams] = await Promise.all([
    prisma.timetable.findMany({
      where: { faculty: { userId }, day: todayWeekDay() },
      include: { batch: { select: { id: true, name: true } } },
      orderBy: { startTime: "asc" },
    }),
    prisma.attendance.findMany({
      where: { batch: { faculty: { userId } }, date: { gte: today(), lt: addDays(today(), 1) } },
      distinct: ["batchId"],
      select: { batchId: true },
    }),
    prisma.exam.findMany({
      where: { AND: [facultyExams(userId), { date: { lt: today() }, results: { none: {} } }] },
      orderBy: { date: "desc" },
      take: 5,
    }),
  ]);
  const markedBatches = new Set(marked.map((item) => item.batchId));
  return [
    ...classes.map((slot) => ({
      id: `class-${slot.id}-${toDateKey()}-${markedBatches.has(slot.batchId)}`,
      title: `${slot.batch.name} at ${formatTime(slot.startTime)}`,
      detail: markedBatches.has(slot.batchId) ? "Attendance is marked" : "Attendance is not marked yet",
      href: "/faculty/attendance",
    })),
    ...exams.map((exam) => ({
      id: `exam-${exam.id}`,
      title: `Marks pending: ${exam.name}`,
      detail: `Held on ${formatDate(exam.date)}`,
      href: "/faculty/exams",
    })),
  ];
}

async function forStudent(userId: string): Promise<Notification[]> {
  const student = await prisma.student.findUnique({ where: { userId }, select: { id: true, batchId: true } });
  if (!student) return [];

  const [fees, exams, results] = await Promise.all([
    prisma.fee.findMany({
      where: { ...OPEN_FEE, studentId: student.id, dueDate: { lte: addDays(today(), 7) } },
      include: { payments: true },
      orderBy: { dueDate: "asc" },
    }),
    prisma.exam.findMany({
      where: { batchId: student.batchId, date: { gte: today(), lte: addDays(today(), 14) } },
      orderBy: { date: "asc" },
    }),
    prisma.result.findMany({
      where: { studentId: student.id },
      include: { exam: { select: { name: true } } },
      orderBy: { exam: { date: "desc" } },
      take: 2,
    }),
  ]);
  return [
    ...fees.map((fee) => ({
      id: `fee-${fee.id}-${feeBalance(fee)}`,
      title: daysUntil(fee.dueDate) < 0 ? "Fee overdue" : "Fee due soon",
      detail: `${formatCurrency(feeBalance(fee))}, due ${formatDate(fee.dueDate)}`,
      href: "/student/fees",
    })),
    ...exams.map((exam) => ({
      id: `exam-${exam.id}-${toDateKey(exam.date)}`,
      title: `Upcoming exam: ${exam.name}`,
      detail: formatDate(exam.date),
      href: "/student",
    })),
    ...results.map((result) => ({
      id: `result-${result.id}-${result.marksObtained}`,
      title: `Result: ${result.exam.name}`,
      detail: `Grade ${result.grade}`,
      href: "/student/results",
    })),
  ];
}

export const GET = route(async () => {
  const user = await requireUser();
  const notifications =
    user.role === "ADMIN"
      ? await forAdmin()
      : user.role === "FACULTY"
        ? await forFaculty(user.id)
        : await forStudent(user.id);
  return NextResponse.json({ notifications: notifications.slice(0, MAX_ITEMS) });
});
