"use client";

import { useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

const HEARTBEAT_INTERVAL_MS = 30_000;

export function PresenceHeartbeat() {
  const heartbeat = useMutation(api.presence.heartbeat);

  useEffect(() => {
    heartbeat();
    const id = setInterval(() => heartbeat(), HEARTBEAT_INTERVAL_MS);
    return () => clearInterval(id);
  }, [heartbeat]);

  return null;
}
