"use client";
import { useEffect, useState } from "react";
import { getCurrentUser } from "@/lib/api/auth";
import type { CurrentUser } from "@/lib/api/auth";

type AuthUser = CurrentUser;

export function useAuthUser() {
  const [user, setUser] = useState<AuthUser | undefined>(undefined);
  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((data) => {
        if (active) setUser(data);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, []);
  return user;
  // null = signed out, object = signed in, undefined = loading
}
