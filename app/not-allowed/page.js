"use client";

import Link from "next/link";
import { useStore } from "@/components/StoreProvider";

export default function NotAllowedPage() {
  const { user } = useStore();

  return (
    <section className="container section-sm">
      <div className="panel card-body center" style={{ maxWidth: 520, margin: "40px auto" }}>
        <h1>Not allowed for this role</h1>
        <p className="muted">
          {user
            ? <>You are signed in as <strong>{user.name}</strong> ({user.role}), which cannot open this page.</>
            : "Please sign in with the required portal security PIN to open this page."}
        </p>
        <div className="row-gap" style={{ justifyContent: "center" }}>
          <Link href="/login" className="btn btn-primary">Open Portal Login</Link>
          <Link href="/" className="btn btn-outline">Go to Home</Link>
        </div>
      </div>
    </section>
  );
}
