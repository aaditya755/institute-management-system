"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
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
import { toDateKey } from "@/lib/dates";

type AddFeeDialogProps = {
  students: Array<{ id: string; name: string; rollNo: string }>;
};

export default function AddFeeDialog({ students }: AddFeeDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await apiRequest("/api/fees", {
        method: "POST",
        body: {
          studentId: form.get("studentId"),
          amount: Number(form.get("amount")),
          dueDate: form.get("dueDate"),
          description: form.get("description"),
        },
      });
      toast.success("✓ Fee added");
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
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Add Fee
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Fee</DialogTitle>
          <DialogDescription>Creates the next installment for the student.</DialogDescription>
        </DialogHeader>

        <form className="mt-4 space-y-4" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="fee-student">Student</Label>
            <select
              id="fee-student"
              name="studentId"
              required
              defaultValue={students.length === 1 ? students[0].id : ""}
              className="h-11 w-full rounded-xl border border-brand-border bg-brand-dark px-3 text-sm text-white outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/40"
            >
              <option value="">Select student</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name} · {student.rollNo}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fee-amount">Amount</Label>
              <Input id="fee-amount" name="amount" type="number" min="1" step="0.01" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fee-due">Due Date</Label>
              <Input id="fee-due" name="dueDate" type="date" required defaultValue={toDateKey()} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="fee-description">Description</Label>
            <Input id="fee-description" name="description" maxLength={200} placeholder="Tuition installment" />
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Add Fee"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
