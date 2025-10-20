"use client";
import { useEffect, useState } from "react";
import { getuser } from "@/lib/api";

type AuthUser = Awaited<ReturnType<typeof getuser>>;

export function useAuthUser() {
  const [user, setUser] = useState<AuthUser | undefined>(undefined);
  useEffect(() => {
    let active = true;
    getuser()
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
