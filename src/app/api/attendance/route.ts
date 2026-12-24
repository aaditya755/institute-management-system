import { NextResponse } from "next/server";
import { requireBatchAccess } from "@/lib/access";
import { ApiError, parseBody, parseMonth, requireUser, route } from "@/lib/api";
import { addDays, fromDateKey, isDateKey, monthRange } from "@/lib/dates";
import prisma from "@/lib/prisma";
import { attendanceSchema } from "@/lib/validation";

export const GET = route(async (request) => {
  const user = await requireUser();
  const { searchParams } = new URL(request.url);
  const batchId = searchParams.get("batchId");
  const date = searchParams.get("date");

  if (batchId) {
    await requireBatchAccess(user, batchId);
    if (!date || !isDateKey(date)) throw new ApiError(400, "date must be a valid date");

    const day = fromDateKey(date);
    const attendance = await prisma.attendance.findMany({
      where: { batchId, date: { gte: day, lt: addDays(day, 1) } },
      select: { id: true, studentId: true, status: true, date: true },
    });
    return NextResponse.json({ attendance });
  }

  const { month, year } = parseMonth(searchParams);
  const student = await prisma.student.findFirst({
    where: user.role === "STUDENT" ? { userId: user.id } : { id: searchParams.get("studentId") ?? "" },
    select: { id: true, batchId: true },
  });
  if (!student) throw new ApiError(404, "Student not found");
  if (user.role !== "STUDENT") await requireBatchAccess(user, student.batchId);

  const { start, end } = monthRange(year, month);
  const attendance = await prisma.attendance.findMany({
    where: { studentId: student.id, date: { gte: start, lt: end } },
    orderBy: { date: "asc" },
  });
  return NextResponse.json({ attendance });
});

export const POST = route(async (request) => {
  const user = await requireUser("ADMIN", "FACULTY");
  const { batchId, date: dateValue, records } = await parseBody(request, attendanceSchema);
  await requireBatchAccess(user, batchId);

  const studentIds = Array.from(new Set(records.map((record) => record.studentId)));
  const enrolled = await prisma.student.count({ where: { batchId, id: { in: studentIds } } });
  if (enrolled !== records.length) {
    throw new ApiError(400, "Some students are not in this batch. Reload the page and try again.");
  }

  const date = fromDateKey(dateValue);
  await prisma.$transaction(
    records.map(({ studentId, status }) =>
      prisma.attendance.upsert({
        where: { studentId_batchId_date: { studentId, batchId, date } },
        update: { status },
        create: { studentId, batchId, date, status },
      }),
    ),
  );

  return NextResponse.json({ count: records.length });
});
