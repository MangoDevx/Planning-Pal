"use client";
import { useEffect, useState } from "react";
import { getuser } from "@/lib/api";

type AuthUser = Awaited<ReturnType<typeof getuser>>;

export function useAuthUser() {
  const [user, setUser] = useState<AuthUser | undefined>(undefined);
  useEffect(() => {
    getuser()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);
  return user;
  // null = signed out, object = signed in, undefined = loading
}
