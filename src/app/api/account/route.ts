import { NextResponse } from "next/server";
import { parseBody, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";
import { accountSchema } from "@/lib/validation";

export const PUT = route(async (request) => {
  const { id } = await requireUser();
  const { name } = await parseBody(request, accountSchema);
  const user = await prisma.user.update({ where: { id }, data: { name }, select: { name: true, email: true } });
  return NextResponse.json({ user });
});
