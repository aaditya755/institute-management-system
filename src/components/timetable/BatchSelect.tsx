"use client";

import { useRouter } from "next/navigation";

type BatchSelectProps = {
  batches: Array<{ id: string; name: string }>;
  selectedId: string;
};

export default function BatchSelect({ batches, selectedId }: BatchSelectProps) {
  const router = useRouter();

  return (
    <select
      aria-label="Batch"
      value={selectedId}
      onChange={(event) => router.push(`/admin/timetable?batchId=${event.target.value}`)}
      className="h-11 rounded-xl border border-brand-border bg-brand-dark px-3 text-sm text-white outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/40"
    >
      {batches.map((batch) => (
        <option key={batch.id} value={batch.id}>
          {batch.name}
        </option>
      ))}
    </select>
  );
}
