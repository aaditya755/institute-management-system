import { NextResponse } from "next/server";
import { requireBatchAccess } from "@/lib/access";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import { today } from "@/lib/dates";
import prisma from "@/lib/prisma";
import { assertSlotIsFree } from "@/lib/schedule";
import { batchSchema } from "@/lib/validation";

type Context = { params: { id: string } };

export const GET = route<Context>(async (_request, { params }) => {
  const user = await requireUser("ADMIN", "FACULTY");
  await requireBatchAccess(user, params.id);

  const batch = await prisma.batch.findUnique({
    where: { id: params.id },
    include: {
      faculty: { select: { id: true, user: { select: { name: true, email: true } } } },
      students: {
        select: { id: true, rollNo: true, user: { select: { name: true, email: true } } },
        orderBy: { rollNo: "asc" },
      },
      timetables: { orderBy: [{ day: "asc" }, { startTime: "asc" }] },
    },
  });

  return NextResponse.json({ batch });
});

export const PUT = route<Context>(async (request, { params }) => {
  await requireUser("ADMIN");
  const data = await parseBody(request, batchSchema);

  const batch = await prisma.$transaction(async (tx) => {
    const previous = await tx.batch.findUnique({ where: { id: params.id } });
    if (!previous) throw new ApiError(404, "Batch not found");
    const updated = await tx.batch.update({ where: { id: params.id }, data });

    const scheduleChanged =
      previous.startTime !== data.startTime ||
      previous.endTime !== data.endTime ||
      previous.subject !== data.subject ||
      previous.facultyId !== data.facultyId ||
      [...previous.days].sort().join() !== [...data.days].sort().join();

    if (scheduleChanged) {
      // Rebuild the slots that came from the batch schedule. Extra slots added by hand stay.
      await tx.timetable.deleteMany({
        where: {
          batchId: params.id,
          day: { in: previous.days },
          startTime: previous.startTime,
          endTime: previous.endTime,
        },
      });

      if (previous.facultyId !== data.facultyId) {
        const extraSlots = await tx.timetable.findMany({
          where: { batchId: params.id, facultyId: previous.facultyId },
        });
        for (const slot of extraSlots) {
          await assertSlotIsFree(tx, { ...slot, facultyId: data.facultyId }, slot.id);
          await tx.timetable.update({ where: { id: slot.id }, data: { facultyId: data.facultyId } });
        }
        await tx.exam.updateMany({
          where: { batchId: params.id, facultyId: previous.facultyId, date: { gte: today() } },
          data: { facultyId: data.facultyId },
        });
      }

      for (const day of data.days) {
        const slot = {
          batchId: params.id,
          facultyId: data.facultyId,
          day,
          startTime: data.startTime,
          endTime: data.endTime,
        };
        await assertSlotIsFree(tx, slot);
        await tx.timetable.create({ data: { ...slot, subject: data.subject } });
      }
    }
    return updated;
  });

  return NextResponse.json({ batch });
});

export const DELETE = route<Context>(async (_request, { params }) => {
  await requireUser("ADMIN");

  await prisma.$transaction(async (tx) => {
    const students = await tx.student.count({ where: { batchId: params.id } });
    if (students > 0) {
      throw new ApiError(409, `Move or delete the ${students} student(s) in this batch first`);
    }
    await tx.attendance.deleteMany({ where: { batchId: params.id } });
    await tx.exam.deleteMany({ where: { batchId: params.id } });
    await tx.batch.delete({ where: { id: params.id } });
  });

  return NextResponse.json({ success: true });
});
