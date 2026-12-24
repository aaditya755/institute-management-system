import { notFound } from "next/navigation";
import StudentForm from "@/components/students/StudentForm";
import { requireRole } from "@/lib/auth-helpers";
import prisma from "@/lib/prisma";

export default async function EditStudentPage({ params }: { params: { id: string } }) {
  await requireRole("ADMIN");
  const student = await prisma.student.findUnique({
    where: { id: params.id },
    include: { user: { select: { name: true, email: true } } },
  });
  if (!student) notFound();

  const { user, rollNo, batchId, phone, parentPhone, address } = student;
  return (
    <StudentForm
      id={student.id}
      initialValues={{ ...user, rollNo, batchId, phone, parentPhone, address, password: "" }}
    />
  );
}
