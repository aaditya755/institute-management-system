import { NextResponse } from "next/server";
import { requireUser, route } from "@/lib/api";
import { getDashboardStats } from "@/lib/dashboard";

export const GET = route(async () => {
  await requireUser("ADMIN");
  return NextResponse.json(await getDashboardStats());
});
