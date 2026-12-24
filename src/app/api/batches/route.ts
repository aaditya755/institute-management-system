import { NextResponse } from "next/server";
import { parseBody, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";
import { assertSlotIsFree } from "@/lib/schedule";
import { batchSchema } from "@/lib/validation";

export const GET = route(async () => {
  const user = await requireUser("ADMIN", "FACULTY");

  const batches = await prisma.batch.findMany({
    where: user.role === "FACULTY" ? { faculty: { userId: user.id } } : undefined,
    include: {
      faculty: { select: { id: true, user: { select: { name: true } } } },
      students: {
        select: { id: true, rollNo: true, user: { select: { name: true } } },
        orderBy: { rollNo: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    batches: batches.map((batch) => ({
      ...batch,
      studentCount: batch.students.length,
      facultyName: batch.faculty.user.name,
    })),
  });
});

export const POST = route(async (request) => {
  await requireUser("ADMIN");
  const data = await parseBody(request, batchSchema);

  const batch = await prisma.$transaction(async (tx) => {
    const created = await tx.batch.create({ data });
    for (const day of data.days) {
      const slot = {
        batchId: created.id,
        facultyId: data.facultyId,
        day,
        startTime: data.startTime,
        endTime: data.endTime,
      };
      await assertSlotIsFree(tx, slot);
      await tx.timetable.create({ data: { ...slot, subject: data.subject } });
    }
    return created;
  });

  return NextResponse.json({ batch }, { status: 201 });
});
