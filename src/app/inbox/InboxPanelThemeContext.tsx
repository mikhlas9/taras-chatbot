"use client";

import { createContext, useContext } from "react";

export type InboxPanelTheme = "light" | "dark";

const InboxPanelThemeContext = createContext<InboxPanelTheme>("dark");

export function InboxPanelThemeProvider({
  value,
  children,
}: {
  value: InboxPanelTheme;
  children: React.ReactNode;
}) {
  return (
    <InboxPanelThemeContext.Provider value={value}>
      {children}
    </InboxPanelThemeContext.Provider>
  );
}

export function useInboxPanelTheme() {
  return useContext(InboxPanelThemeContext);
}
