import type { Prisma } from "@prisma/client";
import { ApiError } from "@/lib/api";
import prisma from "@/lib/prisma";

type CurrentUser = { id: string; role: "ADMIN" | "FACULTY" | "STUDENT" };

/** Exams a faculty member runs: their own, and any for a batch they now teach. */
export function facultyExams(userId: string): Prisma.ExamWhereInput {
  return { OR: [{ faculty: { userId } }, { batch: { faculty: { userId } } }] };
}

export async function requireBatchAccess(user: CurrentUser, batchId: string) {
  const batch = await prisma.batch.findUnique({
    where: { id: batchId },
    select: { id: true, facultyId: true, faculty: { select: { userId: true } } },
  });
  if (!batch) throw new ApiError(404, "Batch not found");
  if (user.role !== "ADMIN" && !(user.role === "FACULTY" && batch.faculty.userId === user.id)) {
    throw new ApiError(403, "You do not teach this batch");
  }
  return batch;
}

export async function requireExamAccess(user: CurrentUser, examId: string) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      faculty: { select: { userId: true } },
      batch: { select: { faculty: { select: { userId: true } } } },
    },
  });
  if (!exam) throw new ApiError(404, "Exam not found");
  const runsExam = exam.faculty.userId === user.id || exam.batch.faculty.userId === user.id;
  if (user.role !== "ADMIN" && !(user.role === "FACULTY" && runsExam)) {
    throw new ApiError(403, "This exam belongs to another faculty member");
  }
  return exam;
}
