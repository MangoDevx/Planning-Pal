"use client";

import { useEffect } from "react";
import { ensurePushSubscription } from "@/lib/utils/push";

export default function ServiceWorkerBridge() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js");
        if (!cancelled) {
          try {
            await ensurePushSubscription(registration);
          } catch (error) {
            console.warn("Push subscription failed", error);
          }
        }
      } catch (error) {
        console.warn("Service worker registration failed", error);
      }
    };
    register();
    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
