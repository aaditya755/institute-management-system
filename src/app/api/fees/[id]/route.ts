import { NextResponse } from "next/server";
import { ApiError, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";

export const DELETE = route<{ params: { id: string } }>(async (_request, { params }) => {
  await requireUser("ADMIN");
  const deleted = await prisma.fee.deleteMany({
    where: { id: params.id, status: "UNPAID", payments: { none: {} } },
  });
  if (deleted.count === 0) {
    throw new ApiError(409, "Only an unpaid fee with no payments can be deleted");
  }
  return NextResponse.json({ success: true });
});
