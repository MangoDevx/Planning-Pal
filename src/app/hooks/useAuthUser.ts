"use client";
import { useEffect, useState } from "react";
import { me } from "../../lib/api";

type AuthUser = Awaited<ReturnType<typeof me>>;

export function useAuthUser() {
  const [user, setUser] = useState<AuthUser | undefined>(undefined);
  useEffect(() => {
    me()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);
  return user;
  // null = signed out, object = signed in, undefined = loading
}
