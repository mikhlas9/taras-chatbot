# Codebase audit

Quick reference: what’s used, what was removed, and what to keep.

---

## Removed (done)

- **`convex/conversations.ts`** – `listForUser` query. Unused; sidebar uses `listWithPreviews` only.
- **`src/components/UserList.tsx`** – Duplicate import from `convex/react` merged into a single line.
- **Repo root `DESIGN_AND_ROADMAP.md`** – Duplicate of `frontend/DESIGN_AND_ROADMAP.md`; removed to avoid two copies.

---

## All files – purpose

| File | Purpose |
|------|--------|
| **App** | |
| `src/app/layout.tsx` | Root layout, Clerk + Convex providers, metadata |
| `src/app/page.tsx` | Home: auth states (loading / unauthenticated / authenticated), sign-in/up, ChatApp |
| `src/app/sign-in/[[...sign-in]]/page.tsx` | Clerk sign-in page |
| `src/app/sign-up/[[...sign-up]]/page.tsx` | Clerk sign-up page |
| `src/app/globals.css` | Tailwind + theme variables |
| **Components** | |
| `src/components/ConvexClientProvider.tsx` | Convex + Clerk auth provider (required) |
| `src/components/ChatApp.tsx` | Main chat layout, sync user, sidebar + chat area, mobile state |
| `src/components/Sidebar.tsx` | Header, Conversations / Find users tabs, search, lists |
| `src/components/ConversationList.tsx` | Conversation list with preview, unread, online dot |
| `src/components/UserList.tsx` | User search/list, start conversation |
| `src/components/ChatView.tsx` | Messages, input, typing, reactions, delete, send error/retry |
| `src/components/PresenceHeartbeat.tsx` | Calls presence.heartbeat periodically |
| **Lib** | |
| `src/lib/utils.ts` | `cn()`, `formatMessageTime()` – both used |
| **Convex** | |
| `convex/schema.ts` | Tables: users, conversations, messages, presence, typing, unread, reactions |
| `convex/auth.config.ts` | Clerk JWT issuer for Convex |
| `convex/users.ts` | syncCurrentUser, listOthers, search, getCurrent – all used |
| `convex/conversations.ts` | getOrCreate, listWithPreviews, get – all used |
| `convex/messages.ts` | list, send, deleteMessage – all used |
| `convex/presence.ts` | heartbeat, listOnlineUserIds – used |
| `convex/typing.ts` | set, clear, getForConversation – used |
| `convex/unread.ts` | getCountsForUser, markRead – used |
| `convex/reactions.ts` | getForMessages, toggle – used |
| **Config / docs** | |
| `middleware.ts` | Clerk middleware – required |
| `next.config.ts` | Image domains for Clerk – required |
| `tsconfig.json` | Excludes `convex` from Next typecheck – correct |
| `.env.local.example` | Env template – keep for setup |
| `DESIGN_AND_ROADMAP.md` | Design and roadmap – keep |
| `FEATURES.md` | Feature map (7–14) – keep |
| `README_SETUP.md` | Setup steps – keep |
| **Generated** | |
| `convex/_generated/*` | From `npx convex dev` – do not edit; required |

---

## Optional / external

- **`.env.local`** – Local env (not committed). Needed for dev; add to `.gitignore` if not already.
- **`CODEBASE_AUDIT.md`** (this file) – Can delete later if you don’t want it in the repo.

No other files were removed. Everything else in the list above is used and correct to keep.
