import { NextResponse } from "next/server";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import { fromDateKey, toDateKey } from "@/lib/dates";
import { feeBalance } from "@/lib/fees";
import prisma from "@/lib/prisma";
import { paymentSchema } from "@/lib/validation";

export const PATCH = route<{ params: { id: string } }>(async (request, { params }) => {
  await requireUser("ADMIN");
  const data = await parseBody(request, paymentSchema);
  const paidAt = fromDateKey(data.paidDate ?? toDateKey());

  const fee = await prisma.$transaction(async (tx) => {
    // Lock the fee so that a double click cannot record the same payment twice.
    await tx.$queryRaw`SELECT "id" FROM "Fee" WHERE "id" = ${params.id} FOR UPDATE`;
    const current = await tx.fee.findUnique({ where: { id: params.id }, include: { payments: true } });
    if (!current) throw new ApiError(404, "Fee not found");

    const balance = feeBalance(current);
    if (balance <= 0) throw new ApiError(409, "This fee is already paid");
    const amount = data.amount ?? balance;
    if (amount > balance) throw new ApiError(400, `Only ${balance} is left to pay on this fee`);

    await tx.payment.create({ data: { feeId: params.id, amount, paidAt } });
    return tx.fee.update({
      where: { id: params.id },
      data: { status: amount === balance ? "PAID" : "PARTIAL", paidDate: paidAt },
    });
  });

  return NextResponse.json({ fee });
});
