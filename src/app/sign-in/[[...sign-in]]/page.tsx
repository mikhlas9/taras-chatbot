import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <SignIn
        fallbackRedirectUrl="/inbox"
        appearance={{
          elements: {
            rootBox: "mx-auto",
            card: "shadow-lg border border-slate-200",
          },
        }}
      />
    </div>
  );
}
