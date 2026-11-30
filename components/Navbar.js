"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/", label: "Home" },
  { href: "/teachers", label: "Teachers" },
  { href: "/batches", label: "Batches" },
  { href: "/bookings", label: "My Bookings" },
  { href: "/attendance", label: "Attendance" },
  { href: "/dashboard", label: "Payments" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark">♪</span>
          <span>Melodia</span>
        </Link>
        <button className="nav-toggle" aria-label="Toggle menu" onClick={() => setOpen((o) => !o)}>
          {open ? "✕" : "☰"}
        </button>
        <nav className={`nav-links ${open ? "open" : ""}`}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={isActive(l.href) ? "active" : ""} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <Link href="/batches" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
            Book a class
          </Link>
        </nav>
      </div>
    </header>
  );
}
