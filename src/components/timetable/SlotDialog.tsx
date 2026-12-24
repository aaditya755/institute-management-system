"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, errorMessage } from "@/lib/client-api";

const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const selectClassName =
  "h-11 w-full rounded-xl border border-brand-border bg-brand-dark px-3 text-sm text-white outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/40";

type SlotDialogProps = {
  batch: { id: string; name: string };
  faculty: Array<{ id: string; name: string }>;
  /** The slot to edit, or the starting values for a new one. */
  slot: { id?: string; facultyId: string; day: string; startTime: string; endTime: string; subject: string };
  trigger: React.ReactNode;
};

export default function SlotDialog({ batch, faculty, slot, trigger }: SlotDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    try {
      await apiRequest(slot.id ? `/api/timetable?id=${slot.id}` : "/api/timetable", {
        method: slot.id ? "PUT" : "POST",
        body: { ...values, batchId: batch.id },
      });
      toast.success(slot.id ? "✓ Slot updated" : "✓ Slot added");
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(`✗ ${errorMessage(error)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{slot.id ? "Edit Slot" : "Add Slot"}</DialogTitle>
          <DialogDescription>Weekly class for {batch.name}.</DialogDescription>
        </DialogHeader>

        <form className="mt-4 space-y-4" onSubmit={submit}>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="slot-day">Day</Label>
              <select id="slot-day" name="day" defaultValue={slot.day} className={selectClassName}>
                {weekDays.map((day) => (
                  <option key={day}>{day}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="slot-subject">Subject</Label>
              <Input id="slot-subject" name="subject" required defaultValue={slot.subject} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slot-start">Start Time</Label>
              <Input id="slot-start" name="startTime" type="time" required defaultValue={slot.startTime} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slot-end">End Time</Label>
              <Input id="slot-end" name="endTime" type="time" required defaultValue={slot.endTime} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="slot-faculty">Faculty</Label>
            <select id="slot-faculty" name="facultyId" defaultValue={slot.facultyId} className={selectClassName}>
              {faculty.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : slot.id ? "Save Changes" : "Add Slot"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
