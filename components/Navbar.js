"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import RoleSwitcher from "./RoleSwitcher";
import { useStore } from "./StoreProvider";

const allLinks = [
  { href: "/", label: "Home", roles: ["student", "teacher", "admin"] },
  { href: "/teachers", label: "Teachers", roles: ["student", "teacher", "admin"] },
  { href: "/batches", label: "Batches", roles: ["student", "teacher", "admin"] },
  { href: "/bookings", label: "My Bookings", roles: ["student", "teacher", "admin"] },
  { href: "/attendance", label: "Attendance", roles: ["teacher", "admin"] },
  { href: "/dashboard", label: "Payments", roles: ["admin"] },
];

export default function Navbar() {
  const pathname = usePathname();
  const { role } = useStore();
  const [open, setOpen] = useState(false);
  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const links = allLinks.filter((l) => l.roles.includes(role));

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
          <RoleSwitcher />
          <Link href="/batches" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
            Book a class
          </Link>
        </nav>
      </div>
    </header>
  );
}
