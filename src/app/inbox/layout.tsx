import { InboxLayoutClient } from "./InboxLayoutClient";

export default function InboxLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <InboxLayoutClient>{children}</InboxLayoutClient>;
}
