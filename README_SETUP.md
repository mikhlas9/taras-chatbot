# Tars Live Chat – Setup

## 1. Environment variables

Copy the example and fill in your keys:

```bash
cp .env.local.example .env.local
```

- **Convex:** Run `npx convex dev` once. It will prompt you to log in, create a project, and will add `NEXT_PUBLIC_CONVEX_URL` to `.env.local`.
- **Clerk:** From [Clerk Dashboard](https://dashboard.clerk.com) → API Keys, add:
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
  - `CLERK_SECRET_KEY`
- **Convex + Clerk:** In Clerk Dashboard, create a JWT template named **Convex** (do not rename). Copy the Issuer URL and set it in the [Convex Dashboard](https://dashboard.convex.dev) as `CLERK_JWT_ISSUER_DOMAIN` (Environment Variables).

## 2. Run Convex backend

Generate types and sync your backend:

```bash
npx convex dev
```

Leave this running in a terminal. It creates `convex/_generated/` and keeps your backend in sync.

## 3. Run the app

In another terminal:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign up or sign in, then start a conversation from “Find users”.
