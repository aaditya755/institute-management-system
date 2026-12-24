import { notFound } from "next/navigation";
import FacultyForm from "@/components/faculty/FacultyForm";
import { requireRole } from "@/lib/auth-helpers";
import prisma from "@/lib/prisma";

export default async function EditFacultyPage({ params }: { params: { id: string } }) {
  await requireRole("ADMIN");
  const faculty = await prisma.faculty.findUnique({
    where: { id: params.id },
    include: { user: { select: { name: true, email: true } } },
  });
  if (!faculty) notFound();

  const { user, qualification, salary, subjects } = faculty;
  return <FacultyForm id={faculty.id} initialValues={{ ...user, qualification, salary, subjects, password: "" }} />;
}
