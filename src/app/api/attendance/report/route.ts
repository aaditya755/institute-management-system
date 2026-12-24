import { NextResponse } from "next/server";
import { requireBatchAccess } from "@/lib/access";
import { parseMonth, requireUser, route } from "@/lib/api";
import { monthRange } from "@/lib/dates";
import prisma from "@/lib/prisma";

export const GET = route(async (request) => {
  const user = await requireUser("ADMIN", "FACULTY");
  const { searchParams } = new URL(request.url);
  const batchId = searchParams.get("batchId") ?? "";
  const { month, year } = parseMonth(searchParams);
  await requireBatchAccess(user, batchId);

  const { start, end } = monthRange(year, month);
  const students = await prisma.student.findMany({
    where: { batchId },
    select: {
      id: true,
      rollNo: true,
      user: { select: { name: true } },
      attendance: { where: { batchId, date: { gte: start, lt: end } }, select: { status: true } },
    },
    orderBy: { rollNo: "asc" },
  });

  const report = students.map((student) => {
    const count = (status: string) => student.attendance.filter((item) => item.status === status).length;
    const present = count("PRESENT");
    const total = student.attendance.length;
    return {
      studentId: student.id,
      name: student.user.name,
      rollNo: student.rollNo,
      present,
      absent: count("ABSENT"),
      late: count("LATE"),
      total,
      percentage: total === 0 ? 0 : (present / total) * 100,
    };
  });

  return NextResponse.json({ report });
});
