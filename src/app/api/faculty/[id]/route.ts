import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";
import { updateFacultySchema } from "@/lib/validation";

type Context = { params: { id: string } };

export const GET = route<Context>(async (_request, { params }) => {
  await requireUser("ADMIN");
  const faculty = await prisma.faculty.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { id: true, name: true, email: true } },
      batches: true,
      _count: { select: { exams: true } },
    },
  });
  if (!faculty) throw new ApiError(404, "Faculty not found");
  return NextResponse.json({ faculty: { ...faculty, examCount: faculty._count.exams } });
});

export const PUT = route<Context>(async (request, { params }) => {
  await requireUser("ADMIN");
  const { name, email, password, ...details } = await parseBody(request, updateFacultySchema);
  const hashedPassword = password ? await bcrypt.hash(password, 10) : undefined;

  const faculty = await prisma.faculty.update({
    where: { id: params.id },
    data: { ...details, user: { update: { name, email, password: hashedPassword } } },
    include: { user: { select: { name: true, email: true } } },
  });
  return NextResponse.json({ faculty });
});

export const DELETE = route<Context>(async (_request, { params }) => {
  await requireUser("ADMIN");

  await prisma.$transaction(async (tx) => {
    const faculty = await tx.faculty.findUnique({
      where: { id: params.id },
      select: {
        userId: true,
        batches: { select: { name: true } },
        timetables: { select: { batch: { select: { name: true } } } },
      },
    });
    if (!faculty) throw new ApiError(404, "Faculty not found");
    if (faculty.batches.length > 0) {
      const names = faculty.batches.map((batch) => batch.name).join(", ");
      throw new ApiError(409, `Assign another faculty member to ${names} first`);
    }
    if (faculty.timetables.length > 0) {
      const names = Array.from(new Set(faculty.timetables.map((slot) => slot.batch.name))).join(", ");
      throw new ApiError(409, `Change their timetable slots in ${names} first`);
    }

    // Past exams and their results stay, under the faculty member who now teaches the batch.
    const exams = await tx.exam.findMany({
      where: { facultyId: params.id },
      select: { id: true, batch: { select: { facultyId: true } } },
    });
    for (const exam of exams) {
      await tx.exam.update({ where: { id: exam.id }, data: { facultyId: exam.batch.facultyId } });
    }
    await tx.user.delete({ where: { id: faculty.userId } });
  });

  return NextResponse.json({ success: true });
});
