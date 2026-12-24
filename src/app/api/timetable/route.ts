import type { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";
import { assertSlotIsFree } from "@/lib/schedule";
import { slotSchema } from "@/lib/validation";

export const GET = route(async (request) => {
  const user = await requireUser();
  const { searchParams } = new URL(request.url);

  let where: Prisma.TimetableWhereInput;
  if (user.role === "FACULTY") {
    where = { faculty: { userId: user.id } };
  } else if (user.role === "STUDENT") {
    where = { batch: { students: { some: { userId: user.id } } } };
  } else {
    where = {
      batchId: searchParams.get("batchId") ?? undefined,
      facultyId: searchParams.get("facultyId") ?? undefined,
    };
  }

  const timetable = await prisma.timetable.findMany({
    where,
    include: {
      batch: { select: { id: true, name: true } },
      faculty: { select: { id: true, user: { select: { name: true } } } },
    },
    orderBy: [{ day: "asc" }, { startTime: "asc" }],
  });
  return NextResponse.json({ timetable });
});

export const POST = route(async (request) => {
  await requireUser("ADMIN");
  const data = await parseBody(request, slotSchema);
  const slot = await prisma.$transaction(async (tx) => {
    await assertSlotIsFree(tx, data);
    return tx.timetable.create({ data });
  });
  return NextResponse.json({ slot }, { status: 201 });
});

function slotId(request: NextRequest) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) throw new ApiError(400, "id is required");
  return id;
}

export const PUT = route(async (request) => {
  await requireUser("ADMIN");
  const id = slotId(request);
  const data = await parseBody(request, slotSchema);
  const slot = await prisma.$transaction(async (tx) => {
    await assertSlotIsFree(tx, data, id);
    return tx.timetable.update({ where: { id }, data });
  });
  return NextResponse.json({ slot });
});

export const DELETE = route(async (request) => {
  await requireUser("ADMIN");
  await prisma.timetable.delete({ where: { id: slotId(request) } });
  return NextResponse.json({ success: true });
});
