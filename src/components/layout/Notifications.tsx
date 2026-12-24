"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiRequest } from "@/lib/client-api";

type Notification = { id: string; title: string; detail: string; href: string };

const SEEN_KEY = "seen-notifications";

function readSeen(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export default function Notifications() {
  const pathname = usePathname();
  const [items, setItems] = useState<Notification[]>([]);
  const [seen, setSeen] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    setSeen(readSeen());
    apiRequest<{ notifications: Notification[] }>("/api/notifications")
      .then((data) => {
        if (!cancelled) setItems(data.notifications);
      })
      .catch(() => {
        // The bell is not worth an error message. It loads again on the next page.
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const unseen = items.filter((item) => !seen.includes(item.id)).length;

  const markSeen = () => {
    const ids = items.map((item) => item.id);
    setSeen(ids);
    localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
  };

  return (
    <DropdownMenu onOpenChange={(open) => open && markSeen()}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={unseen > 0 ? `Notifications, ${unseen} new` : "Notifications"}
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-brand-muted transition hover:border-violet-500 hover:text-white"
        >
          <Bell className="h-4 w-4" />
          {unseen > 0 ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500" /> : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-96 w-80 overflow-y-auto">
        <DropdownMenuLabel>Notifications</DropdownMenuLabel>
        {items.length === 0 ? (
          <p className="px-3 py-4 text-sm text-brand-muted">You are all caught up.</p>
        ) : (
          items.map((item) => (
            <DropdownMenuItem key={item.id} asChild className="cursor-pointer flex-col items-start gap-0.5 px-3">
              <Link href={item.href}>
                <span className="text-sm text-white">{item.title}</span>
                <span className="text-xs text-brand-muted">{item.detail}</span>
              </Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
