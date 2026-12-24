"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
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

type ConfirmDeleteProps = {
  /** API route that receives the DELETE request. */
  url: string;
  /** What is being deleted, as shown to the user. */
  name: string;
  description: string;
  /** Asks the user to type the name before the button works. */
  requireTyping?: boolean;
  /** Where to go afterwards. Stays on the page if not set. */
  redirectTo?: string;
  /** Replaces the default bin icon button. */
  trigger?: React.ReactNode;
};

export default function ConfirmDelete({
  url,
  name,
  description,
  requireTyping = false,
  redirectTo,
  trigger,
}: ConfirmDeleteProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);

  const confirm = async () => {
    setDeleting(true);
    try {
      await apiRequest(url, { method: "DELETE" });
      toast.success(`✓ ${name} deleted`);
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (error) {
      toast.error(`✗ ${errorMessage(error)}`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setTyped("");
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <button
            type="button"
            aria-label={`Delete ${name}`}
            className="rounded-xl border border-brand-border p-2 text-brand-muted transition hover:border-red-500 hover:text-red-300"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {name}?</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {requireTyping ? (
          <div className="mt-4 space-y-2">
            <Label htmlFor="confirm-name">Type {name} to confirm</Label>
            <Input id="confirm-name" value={typed} onChange={(event) => setTyped(event.target.value)} />
          </div>
        ) : null}

        <DialogFooter className="mt-6">
          <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={confirm}
            disabled={deleting || (requireTyping && typed.trim() !== name)}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
