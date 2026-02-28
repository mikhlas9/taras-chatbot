# Feature map (requirements 7–14)

Where each feature is implemented and how it works.

---

## 7. Online/Offline status

- **Backend:** `convex/presence.ts`
  - `heartbeat` – mutation called periodically to mark user online
  - `listOnlineUserIds` – query returns user IDs with `lastSeenAt` within last 90s
- **Frontend:**
  - `src/components/PresenceHeartbeat.tsx` – calls `heartbeat` every 30s when the app is open
  - `src/components/ConversationList.tsx` – green dot next to each user when their ID is in `listOnlineUserIds`

---

## 8. Typing indicator

- **Backend:** `convex/typing.ts`
  - `set` – mutation to set/refresh typing for current user in a conversation
  - `clear` – mutation to clear typing (e.g. when sending a message)
  - `getForConversation` – query returns user IDs currently typing (filters by `updatedAt` within last 2s)
- **Frontend:** `src/components/ChatView.tsx`
  - On input change: calls `set`, and starts a 2s timeout that calls `clear` when the user stops typing
  - On send: calls `clear` immediately
  - Subscribes to `getForConversation` and shows “X is typing...” (excluding current user)

---

## 11. Delete own messages (soft delete)

- **Backend:** `convex/messages.ts`
  - `deleteMessage` – mutation that sets `deleted: true` and clears `content`; only allows deleting your own messages
- **Schema:** `convex/schema.ts` – `messages` table already has `deleted: v.boolean()`
- **Frontend:** `src/components/ChatView.tsx`
  - Delete (trash) button on your own, non-deleted messages; calls `deleteMessage({ messageId })`
  - Message list shows “*This message was deleted*” in italics when `msg.deleted` is true

---

## 12. Message reactions

- **Backend:** `convex/reactions.ts`
  - `getForMessages` – query returns reaction counts per message and current user’s reactions (for toggle state)
  - `toggle` – mutation to add or remove a reaction (emoji + messageId + userId)
- **Schema:** `convex/schema.ts` – `reactions` table: `messageId`, `userId`, `emoji` with index `by_message_user_emoji`
- **Frontend:** `src/components/ChatView.tsx`
  - Fixed set: 👍 ❤️ 😂 😮 😢
  - Buttons below each message; clicking toggles your reaction; counts shown next to each emoji

---

## 13. Loading & error states

- **Loading:** Already present – spinners in `ConversationList`, `UserList`, and `ChatView` when `useQuery` returns `undefined`
- **Send error + retry:** `src/components/ChatView.tsx`
  - `handleSend` wrapped in try/catch; on failure sets `sendError` and `pendingRetryContent`
  - Red banner above the input with error message and a “Retry” button that resends `pendingRetryContent`

---

## 14. Group chat

- **Status:** Not implemented.
- **Schema:** `convex/schema.ts` – `conversations` already has `participantIds: v.array(v.id("users"))` and optional `name`; can support groups by allowing more than two participants and using `name` for the group title.
- **To implement:** Add a “New group” flow (pick multiple users + group name), create conversation with `participantIds.length > 2` and `name` set; update sidebar to show group name and member count for such conversations; ensure messages and unread work for all participants.
