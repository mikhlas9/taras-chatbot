"use client";

/** Pushpin icon (vertical: round head at top, point at bottom). Use for pinned chats and pinned messages. */
export function PinIcon({ className, size = 16 }: { className?: string; size?: number }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 2a2 2 0 0 1 2 2v2.5a1.5 1.5 0 0 1-1 1.42V20h-2V7.92a1.5 1.5 0 0 1-1-1.42V4a2 2 0 0 1 2-2z" />
    </svg>
  );
}
