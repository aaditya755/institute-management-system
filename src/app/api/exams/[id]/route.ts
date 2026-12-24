import { NextResponse } from "next/server";
import { requireBatchAccess, requireExamAccess } from "@/lib/access";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import { fromDateKey } from "@/lib/dates";
import prisma from "@/lib/prisma";
import { calculateGrade } from "@/lib/utils";
import { examSchema } from "@/lib/validation";

type Context = { params: { id: string } };

export const GET = route<Context>(async (_request, { params }) => {
  const user = await requireUser("ADMIN", "FACULTY");
  await requireExamAccess(user, params.id);

  const exam = await prisma.exam.findUniqueOrThrow({
    where: { id: params.id },
    include: {
      batch: { select: { id: true, name: true } },
      faculty: { select: { id: true, user: { select: { name: true } } } },
      results: {
        include: { student: { select: { id: true, rollNo: true, user: { select: { name: true } } } } },
      },
    },
  });
  return NextResponse.json({ exam: { ...exam, resultsCount: exam.results.length } });
});

export const PUT = route<Context>(async (request, { params }) => {
  const user = await requireUser("ADMIN", "FACULTY");
  const previous = await requireExamAccess(user, params.id);
  const data = await parseBody(request, examSchema);
  const batch = await requireBatchAccess(user, data.batchId);
  const batchChanged = previous.batchId !== data.batchId;

  const exam = await prisma.$transaction(async (tx) => {
    const results = await tx.result.findMany({ where: { examId: params.id } });
    if (results.length > 0 && batchChanged) {
      throw new ApiError(409, "The batch cannot change after results have been entered");
    }
    if (results.some((result) => result.marksObtained > data.totalMarks)) {
      throw new ApiError(409, "Some entered marks are higher than the new total");
    }
    for (const result of results) {
      await tx.result.update({
        where: { id: result.id },
        data: { grade: calculateGrade(result.marksObtained, data.totalMarks) },
      });
    }
    return tx.exam.update({
      where: { id: params.id },
      data: {
        ...data,
        date: fromDateKey(data.date),
        ...(batchChanged ? { facultyId: batch.facultyId } : {}),
      },
    });
  });
  return NextResponse.json({ exam });
});

export const DELETE = route<Context>(async (_request, { params }) => {
  const user = await requireUser("ADMIN", "FACULTY");
  await requireExamAccess(user, params.id);
  await prisma.exam.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
});
