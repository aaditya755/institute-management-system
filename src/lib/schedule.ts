import type { Prisma } from "@prisma/client";
import { ApiError } from "@/lib/api";

type Slot = { batchId: string; facultyId: string; day: string; startTime: string; endTime: string };

/** Rejects a slot when its teacher or its batch is already busy at that time. */
export async function assertSlotIsFree(tx: Prisma.TransactionClient, slot: Slot, ignoreId?: string) {
  const clash = await tx.timetable.findFirst({
    where: {
      day: slot.day,
      startTime: { lt: slot.endTime },
      endTime: { gt: slot.startTime },
      OR: [{ facultyId: slot.facultyId }, { batchId: slot.batchId }],
      ...(ignoreId ? { NOT: { id: ignoreId } } : {}),
    },
    include: { batch: { select: { name: true } } },
  });
  if (clash) {
    const who = clash.batchId === slot.batchId ? "This batch" : "This faculty member";
    throw new ApiError(
      409,
      `${who} already has ${clash.batch.name} on ${clash.day} from ${clash.startTime} to ${clash.endTime}`,
    );
  }
}
