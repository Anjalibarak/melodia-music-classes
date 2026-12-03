"use client";

import Link from "next/link";
import { useStore } from "@/components/StoreProvider";

export default function NotAllowedPage() {
  const { role } = useStore();

  return (
    <section className="container section-sm">
      <div className="panel card-body center" style={{ maxWidth: 520, margin: "40px auto" }}>
        <h1>Not allowed for this role</h1>
        <p className="muted">
          The current role (<strong>{role}</strong>) cannot open this page. Switch roles in the top bar or return home.
        </p>
        <div className="row-gap" style={{ justifyContent: "center" }}>
          <Link href="/" className="btn btn-primary">Go to Home</Link>
          <Link href="/batches" className="btn btn-outline">Browse batches</Link>
        </div>
      </div>
    </section>
  );
}
