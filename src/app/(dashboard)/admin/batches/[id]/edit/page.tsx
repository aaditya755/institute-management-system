import { notFound } from "next/navigation";
import BatchForm from "@/components/batches/BatchForm";
import { requireRole } from "@/lib/auth-helpers";
import prisma from "@/lib/prisma";

export default async function EditBatchPage({ params }: { params: { id: string } }) {
  await requireRole("ADMIN");
  const batch = await prisma.batch.findUnique({
    where: { id: params.id },
    select: { id: true, name: true, subject: true, facultyId: true, startTime: true, endTime: true, days: true },
  });
  if (!batch) notFound();

  const { id, ...values } = batch;
  return <BatchForm id={id} initialValues={values} />;
}
