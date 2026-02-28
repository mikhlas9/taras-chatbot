"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAuth } from "@clerk/nextjs";
import { PresenceHeartbeat } from "@/components/PresenceHeartbeat";
import { cn } from "@/lib/utils";
import { ChatListPanel } from "./ChatListPanel";
import { InboxPanelThemeProvider } from "./InboxPanelThemeContext";

function LoadingSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--clay-bg)]">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-stone-300 border-t-emerald-500" />
    </div>
  );
}

function IconBar() {
  const pathname = usePathname();
  const isInbox = pathname === "/inbox" || (pathname?.startsWith("/inbox/") && !pathname.startsWith("/inbox/find") && !pathname.startsWith("/inbox/new-group"));
  const isFind = pathname === "/inbox/find" || pathname?.startsWith("/inbox/find/");
  const isNewGroup = pathname === "/inbox/new-group";

  const items = [
    { href: "/inbox", label: "Chats", active: isInbox, icon: "chats" },
    { href: "/inbox/find", label: "Find user", active: isFind, icon: "users" },
    { href: "/inbox/new-group", label: "New group", active: isNewGroup, icon: "group" },
  ];

  return (
    <aside className="flex w-16 shrink-0 flex-col items-center border-r border-[var(--clay-border)] bg-[var(--clay-surface)] py-3 shadow-[var(--clay-shadow-sm)]">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          title={item.label}
          className={cn(
            "group relative mb-1 flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl transition",
            item.active
              ? "bg-emerald-500 text-white shadow-[var(--clay-shadow-sm)]"
              : "text-stone-500 hover:bg-[var(--clay-surface-hover)] hover:text-stone-700 hover:shadow-[var(--clay-inset)]"
          )}
        >
          {item.icon === "chats" && (
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          )}
          {item.icon === "users" && (
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          )}
          {item.icon === "group" && (
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          )}
          <span className="pointer-events-none absolute left-full z-50 ml-2 hidden whitespace-nowrap rounded-xl bg-[var(--clay-surface)] px-2.5 py-1.5 text-xs text-[var(--clay-text)] shadow-[var(--clay-shadow)] group-hover:block">
            {item.label}
          </span>
        </Link>
      ))}
      <div className="mt-auto flex flex-col items-center gap-1">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-2xl text-stone-500"
          title="Account"
        >
          <UserButton
            afterSignOutUrl="/"
            appearance={{
              elements: { avatarBox: "h-10 w-10 ring-2 ring-[var(--clay-border)] shadow-[var(--clay-shadow-sm)]" },
            }}
          />
        </div>
      </div>
    </aside>
  );
}

function MiddlePanel({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showFind = pathname === "/inbox/find" || pathname?.startsWith("/inbox/find/");
  const showNewGroup = pathname === "/inbox/new-group";

  if (showFind || showNewGroup) return <>{children}</>;
  return <ChatListPanel />;
}

function EmptyRight() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-[var(--clay-bg)] text-[var(--clay-text-muted)]">
      <p className="text-sm">Select a chat to start messaging</p>
    </div>
  );
}

function InboxContent({ children }: { children: React.ReactNode }) {
  const syncUser = useMutation(api.users.syncCurrentUser);
  const currentUser = useQuery(api.users.getCurrent);
  const syncRetries = useRef(0);

  useEffect(() => {
    syncUser().catch(() => {});
  }, [syncUser]);

  useEffect(() => {
    if (currentUser !== undefined && currentUser === null && syncRetries.current < 5) {
      const t = setTimeout(() => {
        syncRetries.current += 1;
        syncUser().catch(() => {});
      }, 500 * syncRetries.current);
      return () => clearTimeout(t);
    }
  }, [currentUser, syncUser]);

  const pathname = usePathname();
  const isFindOrNewGroup = pathname === "/inbox/find" || pathname?.startsWith("/inbox/find/") || pathname === "/inbox/new-group";

  return (
    <InboxPanelThemeProvider value="light">
      <div className="flex h-screen bg-[var(--clay-bg)] text-[var(--clay-text)]">
        <PresenceHeartbeat />
        <IconBar />
        <section className="flex w-96 shrink-0 flex-col border-r border-[var(--clay-border)] bg-[var(--clay-surface)] shadow-[var(--clay-shadow-sm)]">
          <MiddlePanel>{children}</MiddlePanel>
        </section>
        <main className="flex min-w-0 flex-1 flex-col bg-[var(--clay-bg)]">
          {isFindOrNewGroup ? <EmptyRight /> : children}
        </main>
      </div>
    </InboxPanelThemeProvider>
  );
}

export function InboxLayoutClient({ children }: { children: React.ReactNode }) {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.replace("/");
    }
  }, [isLoaded, isSignedIn, router]);

  if (!isLoaded || !isSignedIn) return <LoadingSpinner />;

  return <InboxContent>{children}</InboxContent>;
}
