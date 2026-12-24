import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import { fromDateKey } from "@/lib/dates";
import { feePaid } from "@/lib/fees";
import prisma from "@/lib/prisma";
import { feeSchema } from "@/lib/validation";

export const GET = route(async (request) => {
  const user = await requireUser("ADMIN", "STUDENT");
  const { searchParams } = new URL(request.url);
  const status = z.enum(["PAID", "UNPAID", "PARTIAL"]).optional().safeParse(searchParams.get("status") ?? undefined);
  if (!status.success) throw new ApiError(400, "status must be PAID, UNPAID or PARTIAL");

  const fees = await prisma.fee.findMany({
    where: {
      ...(user.role === "STUDENT"
        ? { student: { userId: user.id } }
        : { studentId: searchParams.get("studentId") ?? undefined }),
      status: status.data,
    },
    include: {
      payments: { orderBy: { paidAt: "asc" } },
      student: { select: { id: true, rollNo: true, user: { select: { name: true, email: true } } } },
    },
    orderBy: { dueDate: "asc" },
  });

  return NextResponse.json({ fees: fees.map((fee) => ({ ...fee, paidAmount: feePaid(fee) })) });
});

export const POST = route(async (request) => {
  await requireUser("ADMIN");
  const data = await parseBody(request, feeSchema);

  const fee = await prisma.$transaction(async (tx) => {
    const last = await tx.fee.aggregate({
      _max: { installmentNo: true },
      where: { studentId: data.studentId },
    });
    return tx.fee.create({
      data: {
        studentId: data.studentId,
        amount: data.amount,
        dueDate: fromDateKey(data.dueDate),
        installmentNo: (last._max.installmentNo ?? 0) + 1,
        description: data.description || null,
      },
    });
  });

  return NextResponse.json({ fee }, { status: 201 });
});
