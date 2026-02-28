"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import Image from "next/image";
import { useInboxPanelTheme } from "../InboxPanelThemeContext";
import { cn } from "@/lib/utils";

export default function FindUserPage() {
  const theme = useInboxPanelTheme();
  const isDark = theme === "dark";
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const users = useQuery(api.users.search, { searchTerm });
  const getOrCreate = useMutation(api.conversations.getOrCreate);

  async function handleClick(userId: Id<"users">) {
    await getOrCreate({ otherUserId: userId });
    router.push(`/inbox/${userId}`);
  }

  const isLoading = users === undefined;
  type UserDoc = { _id: Id<"users">; name: string; imageUrl?: string };
  const userList = (users ?? []) as UserDoc[];

  return (
    <div className="flex flex-1 flex-col">
      <div className={cn(
        "border-b p-4",
        isDark ? "border-slate-700 bg-slate-800 shadow-sm" : "border-[var(--clay-border)] bg-[var(--clay-surface)] shadow-[var(--clay-shadow-sm)]"
      )}>
        <h2 className={cn("mb-1 text-lg font-semibold", isDark ? "text-white" : "text-[var(--clay-text)]")}>Find user</h2>
        <p className={cn("mb-3 text-sm", isDark ? "text-slate-400" : "text-[var(--clay-text-muted)]")}>Search by name and tap to start a chat.</p>
        <input
          type="search"
          placeholder="Search by name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          autoComplete="off"
          className={cn(
            "w-full rounded-2xl px-4 py-3 text-sm transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20",
            isDark
              ? "border border-slate-600 bg-slate-700 text-white placeholder-slate-400 focus:bg-slate-600"
              : "border border-[var(--clay-border)] bg-[var(--clay-bg)] text-[var(--clay-text)] shadow-[var(--clay-inset)] placeholder-stone-400"
          )}
        />
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className={cn("h-8 w-8 animate-spin rounded-full border-2 border-t-emerald-500", isDark ? "border-slate-600" : "border-stone-300")} />
          </div>
        ) : userList.length === 0 ? (
          <div className={cn(
            "rounded-3xl p-8 text-center",
            isDark ? "border border-slate-700 bg-slate-800 shadow-sm" : "border border-[var(--clay-border)] bg-[var(--clay-surface)] shadow-[var(--clay-shadow-sm)]"
          )}>
            {searchTerm.trim() ? (
              <p className={isDark ? "text-slate-400" : "text-[var(--clay-text-muted)]"}>No users match your search.</p>
            ) : (
              <>
                <div className={cn("mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl", isDark ? "bg-slate-700 text-slate-500" : "bg-[var(--clay-bg)] text-stone-400 shadow-[var(--clay-inset)]")}>
                  <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <p className={cn("font-medium", isDark ? "text-slate-300" : "text-[var(--clay-text)]")}>No other users in the list</p>
                <p className={cn("mt-2 text-sm", isDark ? "text-slate-500" : "text-[var(--clay-text-muted)]")}>
                  Have them sign in to the app so they appear here. Try another account in an incognito window, then refresh.
                </p>
              </>
            )}
          </div>
        ) : (
          <ul className="space-y-1">
            {userList.map((user) => (
              <li key={user._id}>
                <button
                  type="button"
                  onClick={() => handleClick(user._id)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-left transition focus:outline-none focus:ring-2 focus:ring-emerald-500/20",
                    isDark
                      ? "border-transparent bg-slate-700/80 hover:bg-slate-700 ring-1 ring-slate-600/80"
                      : "border-[var(--clay-border)] bg-[var(--clay-surface)] shadow-[var(--clay-shadow-sm)] hover:bg-[var(--clay-surface-hover)] hover:shadow-[var(--clay-inset)]"
                  )}
                >
                  <div className={cn(
                    "relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl ring-1",
                    isDark ? "bg-slate-600 ring-slate-500" : "bg-[var(--clay-bg)] ring-[var(--clay-border)] shadow-[var(--clay-inset)]"
                  )}>
                    {user.imageUrl ? (
                      <Image src={user.imageUrl} alt={user.name} fill className="object-cover" />
                    ) : (
                      <span className={cn("flex h-full items-center justify-center text-base font-semibold", isDark ? "text-emerald-400" : "text-emerald-600")}>
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className={cn("truncate font-medium", isDark ? "text-slate-200" : "text-[var(--clay-text)]")}>{user.name}</span>
                  <svg className="ml-auto h-5 w-5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
