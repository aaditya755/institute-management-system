"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, errorMessage } from "@/lib/client-api";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await apiRequest("/api/account", { method: "PUT", body: { name: form.get("name") } });
      toast.success("✓ Profile updated");
      router.refresh();
    } catch (error) {
      toast.error(`✗ ${errorMessage(error)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="mt-5 space-y-4" onSubmit={submit}>
      <div className="space-y-2">
        <Label htmlFor="profile-name">Full Name</Label>
        <Input id="profile-name" name="name" required minLength={2} defaultValue={name} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="profile-email">Email</Label>
        <Input id="profile-email" value={email} disabled />
        <p className="text-xs text-brand-muted">Your sign-in email can only be changed by an admin.</p>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Profile"}
        </Button>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    if (form.get("newPassword") !== form.get("confirmPassword")) {
      toast.error("✗ The new passwords do not match");
      return;
    }
    setSaving(true);
    try {
      await apiRequest("/api/account/password", {
        method: "PUT",
        body: { currentPassword: form.get("currentPassword"), newPassword: form.get("newPassword") },
      });
      toast.success("✓ Password changed");
      element.reset();
    } catch (error) {
      toast.error(`✗ ${errorMessage(error)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="mt-5 space-y-4" onSubmit={submit}>
      <div className="space-y-2">
        <Label htmlFor="current-password">Current Password</Label>
        <Input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="new-password">New Password</Label>
        <Input
          id="new-password"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm-password">Confirm New Password</Label>
        <Input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Change Password"}
        </Button>
      </div>
    </form>
  );
}
