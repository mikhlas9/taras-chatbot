"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { useInboxPanelTheme } from "../InboxPanelThemeContext";

export default function NewGroupPage() {
  const theme = useInboxPanelTheme();
  const isDark = theme === "dark";
  const router = useRouter();
  const [step, setStep] = useState<"members" | "name">("members");
  const [selectedIds, setSelectedIds] = useState<Set<Id<"users">>>(new Set());
  const [groupName, setGroupName] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const users = useQuery(api.users.search, { searchTerm });
  const createGroup = useMutation(api.conversations.createGroup);

  const toggleUser = (userId: Id<"users">) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const handleContinue = () => {
    if (selectedIds.size < 1) return;
    setStep("name");
  };

  const handleCreate = async () => {
    const name = groupName.trim() || undefined;
    if (selectedIds.size < 1) return;
    try {
      const conversationId = await createGroup({
        name: name ?? "Group",
        memberIds: Array.from(selectedIds),
      });
      router.push(`/inbox/group/${conversationId}`);
    } catch (e) {
      console.error(e);
    }
  };

  type UserDoc = { _id: Id<"users">; name: string; imageUrl?: string };

  return (
    <div className="flex flex-1 flex-col">
      <div className={cn("border-b p-4", isDark ? "border-slate-700 bg-slate-800 shadow-sm" : "border-[var(--clay-border)] bg-[var(--clay-surface)] shadow-[var(--clay-shadow-sm)]")}>
        {step === "members" ? (
          <>
            <div className="mb-2 flex items-center justify-between">
              <h2 className={cn("text-lg font-semibold", isDark ? "text-white" : "text-[var(--clay-text)]")}>New group</h2>
              <Link
                href="/inbox"
                className={cn("cursor-pointer text-sm font-medium", isDark ? "text-slate-400 hover:text-slate-300" : "text-[var(--clay-text-muted)] hover:text-[var(--clay-text)]")}
              >
                Cancel
              </Link>
            </div>
            <p className={cn("mb-3 text-sm", isDark ? "text-slate-400" : "text-[var(--clay-text-muted)]")}>Pick at least one member.</p>
            <input
              type="search"
              placeholder="Search by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={cn(
                "w-full rounded-2xl px-4 py-3 text-sm transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20",
                isDark
                  ? "border border-slate-600 bg-slate-700 text-white placeholder-slate-400 focus:bg-slate-600"
                  : "border border-[var(--clay-border)] bg-[var(--clay-bg)] text-[var(--clay-text)] shadow-[var(--clay-inset)] placeholder-stone-400"
              )}
            />
          </>
        ) : (
          <>
            <div className="mb-2 flex items-center justify-between">
              <h2 className={cn("text-lg font-semibold", isDark ? "text-white" : "text-[var(--clay-text)]")}>Group name</h2>
              <Link
                href="/inbox"
                className={cn("cursor-pointer text-sm font-medium", isDark ? "text-slate-400 hover:text-slate-300" : "text-[var(--clay-text-muted)] hover:text-[var(--clay-text)]")}
              >
                Cancel
              </Link>
            </div>
            <input
              type="text"
              placeholder="e.g. Weekend plans"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className={cn(
                "w-full rounded-2xl px-4 py-3 text-sm transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20",
                isDark
                  ? "border border-slate-600 bg-slate-700 text-white placeholder-slate-400 focus:bg-slate-600"
                  : "border border-[var(--clay-border)] bg-[var(--clay-bg)] text-[var(--clay-text)] shadow-[var(--clay-inset)] placeholder-stone-400"
              )}
            />
          </>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {step === "members" ? (
          <>
            {selectedIds.size > 0 && (
              <div className="mb-4">
                <button
                  type="button"
                  onClick={handleContinue}
                  className="w-full cursor-pointer rounded-2xl bg-emerald-500 py-3.5 text-sm font-semibold text-white shadow-[var(--clay-shadow-sm)] transition hover:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                >
                  Continue ({selectedIds.size} selected)
                </button>
              </div>
            )}
            {users === undefined ? (
              <div className="flex justify-center py-12">
                <div className={cn("h-8 w-8 animate-spin rounded-full border-2 border-t-emerald-500", isDark ? "border-slate-600" : "border-stone-300")} />
              </div>
            ) : (users as UserDoc[]).length === 0 ? (
              <div className={cn("rounded-3xl p-8 text-center", isDark ? "border border-slate-700 bg-slate-800 text-slate-400" : "border border-[var(--clay-border)] bg-[var(--clay-surface)] text-[var(--clay-text-muted)] shadow-[var(--clay-shadow-sm)]")}>
                <p>No users match your search.</p>
              </div>
            ) : (
              <ul className="space-y-1">
                {(users as UserDoc[]).map((user) => {
                  const isSelected = selectedIds.has(user._id);
                  return (
                    <li key={user._id}>
                      <button
                        type="button"
                        onClick={() => toggleUser(user._id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-left transition",
                          isSelected
                            ? isDark
                              ? "border-emerald-500 bg-emerald-900/40 ring-2 ring-emerald-500/30"
                              : "border-emerald-400 bg-[var(--clay-accent-soft)] ring-2 ring-emerald-500/30 shadow-[var(--clay-inset)]"
                            : isDark
                              ? "border-slate-600 bg-slate-700/80 hover:bg-slate-700 ring-1 ring-slate-600/80"
                              : "border-[var(--clay-border)] bg-[var(--clay-surface)] shadow-[var(--clay-shadow-sm)] hover:bg-[var(--clay-surface-hover)] hover:shadow-[var(--clay-inset)]"
                        )}
                      >
                        <div className={cn("relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl ring-1", isDark ? "bg-slate-600 ring-slate-500" : "bg-[var(--clay-bg)] ring-[var(--clay-border)] shadow-[var(--clay-inset)]")}>
                          {user.imageUrl ? (
                            <Image src={user.imageUrl} alt={user.name} fill className="object-cover" />
                          ) : (
                            <span className={cn("flex h-full items-center justify-center text-base font-semibold", isDark ? "text-emerald-400" : "text-emerald-600")}>
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <span className={cn("flex-1 truncate font-medium", isDark ? "text-slate-200" : "text-[var(--clay-text)]")}>{user.name}</span>
                        {isSelected && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-xl bg-emerald-500 text-sm font-bold text-white shadow-[var(--clay-shadow-sm)]">
                            ✓
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        ) : (
          <div className={cn("rounded-3xl p-6", isDark ? "border border-slate-700 bg-slate-800 shadow-sm" : "border border-[var(--clay-border)] bg-[var(--clay-surface)] shadow-[var(--clay-shadow-sm)]")}>
            <p className={cn("mb-6 text-sm", isDark ? "text-slate-400" : "text-[var(--clay-text-muted)]")}>
              {selectedIds.size} member{selectedIds.size !== 1 ? "s" : ""} selected.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep("members")}
                className={cn(
                  "cursor-pointer rounded-2xl px-5 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-offset-2",
                  isDark
                    ? "border-2 border-slate-600 bg-slate-700 text-slate-200 hover:border-slate-500 focus:ring-slate-400"
                    : "border-2 border-[var(--clay-border)] bg-[var(--clay-surface)] text-[var(--clay-text)] shadow-[var(--clay-shadow-sm)] hover:bg-[var(--clay-surface-hover)] focus:ring-stone-400"
                )}
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleCreate}
                className="cursor-pointer rounded-2xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white shadow-[var(--clay-shadow-sm)] transition hover:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
              >
                Create group
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
