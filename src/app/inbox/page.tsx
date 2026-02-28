import Link from "next/link";

export default function InboxPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-[var(--clay-border)] bg-[var(--clay-surface)] shadow-[var(--clay-shadow)]">
          <svg className="h-10 w-10 text-[var(--clay-text-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-[var(--clay-text)]">Select a conversation</h2>
        <p className="mt-2 text-[var(--clay-text-muted)]">
          Choose a chat from the sidebar, or{" "}
          <Link href="/inbox/find" className="cursor-pointer font-medium text-emerald-600 hover:text-emerald-500 hover:underline">
            find a user
          </Link>{" "}
          or{" "}
          <Link href="/inbox/new-group" className="cursor-pointer font-medium text-emerald-600 hover:text-emerald-500 hover:underline">
            create a group
          </Link>{" "}
          to start a new chat.
        </p>
      </div>
    </div>
  );
}
