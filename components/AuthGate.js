"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "./StoreProvider";

// Redirect unauthenticated visitors directly to /login before showing any page.
export default function AuthGate({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready } = useStore();
  const isLoginPage = pathname === "/login";

  useEffect(() => {
    if (ready && !user && !isLoginPage) {
      router.replace("/login");
    }
  }, [ready, user, isLoginPage, router]);

  if (isLoginPage) return children;
  if (!ready || !user) {
    return (
      <section className="container section-sm">
        <div className="empty panel">Opening login page…</div>
      </section>
    );
  }

  return children;
}
