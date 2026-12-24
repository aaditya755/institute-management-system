import { notFound } from "next/navigation";
import ExamForm from "@/components/exams/ExamForm";
import { requireRole } from "@/lib/auth-helpers";
import { toDateKey } from "@/lib/dates";
import prisma from "@/lib/prisma";

export default async function EditExamPage({ params }: { params: { id: string } }) {
  await requireRole("ADMIN");
  const exam = await prisma.exam.findUnique({
    where: { id: params.id },
    select: { id: true, name: true, batchId: true, subject: true, date: true, totalMarks: true },
  });
  if (!exam) notFound();

  const { id, date, ...values } = exam;
  return <ExamForm id={id} initialValues={{ ...values, date: toDateKey(date) }} />;
}
