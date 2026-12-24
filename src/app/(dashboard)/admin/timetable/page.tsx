import { Plus } from "lucide-react";
import ConfirmDelete from "@/components/common/ConfirmDelete";
import BatchSelect from "@/components/timetable/BatchSelect";
import SlotDialog from "@/components/timetable/SlotDialog";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth-helpers";
import { formatTime } from "@/lib/utils";

type TimetablePageProps = {
  searchParams?: {
    batchId?: string;
  };
};

const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type BatchDefaults = { subject: string; facultyId: string; startTime: string; endTime: string };

function newSlot({ subject, facultyId, startTime, endTime }: BatchDefaults) {
  return { subject, facultyId, startTime, endTime };
}

export default async function AdminTimetablePage({ searchParams }: TimetablePageProps) {
  await requireRole("ADMIN");

  const batches = await prisma.batch.findMany({
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
      subject: true,
      facultyId: true,
      startTime: true,
      endTime: true,
    },
  });
  const facultyMembers = await prisma.faculty.findMany({
    select: { id: true, user: { select: { name: true } } },
    orderBy: { user: { name: "asc" } },
  });
  const faculty = facultyMembers.map((member) => ({ id: member.id, name: member.user.name }));

  const selectedBatch = batches.find((batch) => batch.id === searchParams?.batchId) ?? batches[0];

  const timetable = await prisma.timetable.findMany({
    where: { batchId: selectedBatch?.id ?? "" },
    include: {
      faculty: {
        include: {
          user: {
            select: {
              name: true,
            },
          },
        },
      },
      batch: {
        select: {
          name: true,
        },
      },
    },
    orderBy: [{ startTime: "asc" }, { day: "asc" }],
  });

  const timeSlots = Array.from(new Set(timetable.map((item) => `${item.startTime}-${item.endTime}`)));

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-outfit text-3xl font-semibold text-white">Timetable</h1>
          <p className="mt-1 text-sm text-brand-muted">Weekly academic schedule across all instructional batches.</p>
        </div>
        {selectedBatch ? (
          <div className="flex gap-3">
            <BatchSelect batches={batches} selectedId={selectedBatch.id} />
            <SlotDialog
              batch={selectedBatch}
              faculty={faculty}
              slot={{ ...newSlot(selectedBatch), day: "Mon" }}
              trigger={
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                  Add Slot
                </button>
              }
            />
          </div>
        ) : null}
      </div>

      <div className="premium-card overflow-x-auto rounded-3xl p-5">
        <div className="grid min-w-[900px] grid-cols-7 gap-3">
          <div className="rounded-2xl border border-brand-border bg-brand-dark p-4 text-sm font-medium text-brand-muted">
            Time
          </div>
          {weekDays.map((day) => (
            <div
              key={day}
              className="rounded-2xl border border-brand-border bg-brand-dark p-4 text-center text-sm font-medium text-white"
            >
              {day}
            </div>
          ))}

          {timeSlots.map((slot) => {
            const [startTime, endTime] = slot.split("-");
            return (
              <div key={slot} className="contents">
                <div className="rounded-2xl border border-brand-border bg-white/[0.02] p-4 text-sm text-brand-muted">
                  {formatTime(startTime)}
                  <br />
                  <span className="text-xs">{formatTime(endTime)}</span>
                </div>
                {weekDays.map((day) => {
                  const entry = timetable.find(
                    (item) => item.day === day && item.startTime === startTime && item.endTime === endTime,
                  );

                  return (
                    <div key={`${slot}-${day}`} className="min-h-32 rounded-2xl border border-brand-border bg-white/[0.02] p-3">
                      {entry ? (
                        <div className="h-full rounded-2xl border border-violet-500/20 bg-violet-500/10 p-3">
                          <p className="font-medium text-white">{entry.subject}</p>
                          <p className="mt-1 text-xs text-brand-muted">{entry.faculty.user.name}</p>
                          <p className="mt-3 text-xs text-brand-muted">
                            {entry.batch.name} · {formatTime(entry.startTime)} - {formatTime(entry.endTime)}
                          </p>
                          <div className="mt-3 flex gap-2 text-xs">
                            <SlotDialog
                              batch={selectedBatch}
                              faculty={faculty}
                              slot={entry}
                              trigger={
                                <button type="button" className="rounded-lg border border-brand-border px-2 py-1 text-brand-muted transition hover:border-violet-500 hover:text-white">
                                  Edit
                                </button>
                              }
                            />
                            <ConfirmDelete
                              url={`/api/timetable?id=${entry.id}`}
                              name={`${entry.day} ${entry.subject} slot`}
                              description="This removes the weekly class from the timetable."
                              trigger={
                                <button type="button" className="rounded-lg border border-brand-border px-2 py-1 text-brand-muted transition hover:border-red-500 hover:text-red-300">
                                  Delete
                                </button>
                              }
                            />
                          </div>
                        </div>
                      ) : (
                        <SlotDialog
                          batch={selectedBatch}
                          faculty={faculty}
                          slot={{ ...newSlot(selectedBatch), day, startTime, endTime }}
                          trigger={
                            <button
                              type="button"
                              className="flex h-full w-full items-center justify-center rounded-2xl border border-dashed border-brand-border text-brand-muted transition hover:border-violet-500 hover:text-white"
                              aria-label={`Add slot for ${day} ${slot}`}
                            >
                              <Plus className="h-5 w-5" />
                            </button>
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
