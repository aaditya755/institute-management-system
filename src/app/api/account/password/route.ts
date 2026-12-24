import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";
import { passwordChangeSchema } from "@/lib/validation";

export const PUT = route(async (request) => {
  const { id } = await requireUser();
  const { currentPassword, newPassword } = await parseBody(request, passwordChangeSchema);

  const user = await prisma.user.findUniqueOrThrow({ where: { id }, select: { password: true } });
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw new ApiError(400, "Your current password is not correct");
  }
  await prisma.user.update({ where: { id }, data: { password: await bcrypt.hash(newPassword, 10) } });
  return NextResponse.json({ success: true });
});
