"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import Image from "next/image";

interface UserListProps {
  searchTerm: string;
  onSelectUser: (conversationId: Id<"conversations">) => void;
}

export function UserList({ searchTerm, onSelectUser }: UserListProps) {
  const users = useQuery(api.users.search, { searchTerm });
  const getOrCreate = useMutation(api.conversations.getOrCreate);

  async function handleClick(userId: Id<"users">) {
    const conversationId = await getOrCreate({ otherUserId: userId });
    onSelectUser(conversationId);
  }

  if (users === undefined) {
    return (
      <div className="flex justify-center py-8">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-600 border-t-emerald-400" />
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="px-4 py-6 text-center text-sm text-slate-500">
        {searchTerm.trim() ? (
          "No users match your search."
        ) : (
          <>
            <p className="font-medium text-slate-400">No other users in the list.</p>
            <p className="mt-3 text-left">
              <strong>Both accounts must open this app while signed in</strong> so they appear here. Try this:
            </p>
            <ol className="mt-2 list-inside list-decimal space-y-1 text-left">
              <li>Open this app in an <strong>incognito/private window</strong> (or another browser).</li>
              <li>Sign in with the <strong>other</strong> user.</li>
              <li>Wait for the chat screen to load (that syncs them to the directory).</li>
              <li>Come back to this tab and refresh — the other user should appear below.</li>
            </ol>
            <p className="mt-3 text-slate-400">
              If you don’t see your own name in the header above, Convex auth may be misconfigured (check <code className="rounded bg-slate-800 px-1">CLERK_JWT_ISSUER_DOMAIN</code> in the Convex dashboard).
            </p>
          </>
        )}
      </div>
    );
  }

  type UserDoc = { _id: Id<"users">; name: string; imageUrl?: string };
  return (
    <ul className="py-2">
      {(users as UserDoc[]).map((user) => (
        <li key={user._id}>
          <button
            type="button"
            onClick={() => handleClick(user._id)}
            className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-800"
          >
            <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-full bg-slate-700">
              {user.imageUrl ? (
                <Image
                  src={user.imageUrl}
                  alt={user.name}
                  fill
                  className="object-cover"
                />
              ) : (
                <span className="flex h-full items-center justify-center text-lg font-medium text-slate-400">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <span className="truncate font-medium text-white">{user.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
