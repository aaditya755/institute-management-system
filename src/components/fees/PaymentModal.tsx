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
import { toDateKey } from "@/lib/dates";
import { formatCurrency } from "@/lib/utils";

type PaymentModalProps = {
  feeId: string;
  studentName: string;
  /** What is still left to pay. */
  balance: number;
};

export default function PaymentModal({ feeId, studentName, balance }: PaymentModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(balance));
  const [paidDate, setPaidDate] = useState(toDateKey());
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await apiRequest(`/api/fees/${feeId}/pay`, { method: "PATCH", body: { amount: Number(amount), paidDate } });
      toast.success(Number(amount) < balance ? "✓ Part payment recorded" : "✓ Fee marked as paid");
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(`✗ ${errorMessage(error)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setAmount(String(balance));
        setPaidDate(toDateKey());
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="rounded-xl border border-brand-border px-3 py-2 text-xs text-brand-muted transition hover:border-violet-500 hover:text-white"
        >
          Mark Paid
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm Payment</DialogTitle>
          <DialogDescription>
            {studentName} has {formatCurrency(balance)} left to pay on this installment. Enter a smaller amount to record a
            part payment.
          </DialogDescription>
        </DialogHeader>

        <form className="mt-4 space-y-4" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="amount">Amount Received</Label>
            <Input
              id="amount"
              type="number"
              min="0.01"
              max={balance}
              step="0.01"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="paidDate">Paid Date</Label>
            <Input
              id="paidDate"
              type="date"
              max={toDateKey()}
              required
              value={paidDate}
              onChange={(event) => setPaidDate(event.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Confirm Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
