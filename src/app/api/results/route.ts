import { NextResponse } from "next/server";
import { requireBatchAccess, requireExamAccess } from "@/lib/access";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";
import { calculateGrade } from "@/lib/utils";
import { resultsSchema } from "@/lib/validation";

const examSummary = { select: { name: true, subject: true, totalMarks: true, date: true } };

export const GET = route(async (request) => {
  const user = await requireUser();
  const { searchParams } = new URL(request.url);
  const examId = searchParams.get("examId");

  if (user.role !== "STUDENT" && examId) {
    await requireExamAccess(user, examId);
    const results = await prisma.result.findMany({
      where: { examId },
      include: {
        student: { select: { id: true, rollNo: true, user: { select: { name: true } } } },
        exam: examSummary,
      },
      orderBy: { student: { rollNo: "asc" } },
    });
    return NextResponse.json({ results });
  }

  const student = await prisma.student.findFirst({
    where: user.role === "STUDENT" ? { userId: user.id } : { id: searchParams.get("studentId") ?? "" },
    select: { id: true, batchId: true },
  });
  if (!student) throw new ApiError(404, "Student not found");
  if (user.role !== "STUDENT") await requireBatchAccess(user, student.batchId);

  const results = await prisma.result.findMany({
    where: { studentId: student.id, examId: examId ?? undefined },
    include: { exam: examSummary },
    orderBy: { exam: { date: "desc" } },
  });
  return NextResponse.json({ results });
});

export const POST = route(async (request) => {
  const user = await requireUser("ADMIN", "FACULTY");
  const { examId, results } = await parseBody(request, resultsSchema);
  const exam = await requireExamAccess(user, examId);

  if (results.some((result) => result.marksObtained > exam.totalMarks)) {
    throw new ApiError(400, `Marks cannot be higher than ${exam.totalMarks}`);
  }
  const studentIds = Array.from(new Set(results.map((result) => result.studentId)));
  const enrolled = await prisma.student.count({ where: { batchId: exam.batchId, id: { in: studentIds } } });
  if (enrolled !== results.length) {
    throw new ApiError(400, "Some students are not in this batch. Reload the page and try again.");
  }

  await prisma.$transaction(
    results.map(({ studentId, marksObtained, remarks }) => {
      const values = {
        marksObtained,
        grade: calculateGrade(marksObtained, exam.totalMarks),
        remarks: remarks || null,
      };
      return prisma.result.upsert({
        where: { examId_studentId: { examId, studentId } },
        update: values,
        create: { examId, studentId, ...values },
      });
    }),
  );
  return NextResponse.json({ count: results.length });
});
