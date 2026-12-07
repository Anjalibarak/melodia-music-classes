"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import RoleSwitcher from "./RoleSwitcher";
import { useStore } from "./StoreProvider";

const allLinks = [
  { href: "/", label: "Home", roles: ["guest", "student", "teacher", "admin"] },
  { href: "/teachers", label: "Teachers", roles: ["guest", "student", "teacher", "admin"] },
  { href: "/batches", label: "Batches", roles: ["guest", "student", "teacher", "admin"] },
  { href: "/bookings", label: "My Bookings", roles: ["guest", "student", "teacher", "admin"] },
  { href: "/attendance", label: "Attendance", roles: ["teacher", "admin"] },
  { href: "/dashboard", label: "Payments", roles: ["admin"] },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user } = useStore();
  const [open, setOpen] = useState(false);

  // Hide the main navbar inside the (auth) route group (/login).
  if (pathname.startsWith("/login")) return null;

  const currentRole = user?.role || "guest";
  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const links = user ? allLinks.filter((l) => l.roles.includes(currentRole)) : [];

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link href={user ? "/" : "/login"} className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark">♪</span>
          <span>Melodia</span>
        </Link>
        {user && (
          <>
            <button className="nav-toggle" aria-label="Toggle menu" onClick={() => setOpen((o) => !o)}>
              {open ? "✕" : "☰"}
            </button>
            <nav className={`nav-links ${open ? "open" : ""}`}>
              {links.map((l) => (
                <Link key={l.href} href={l.href} className={isActive(l.href) ? "active" : ""} onClick={() => setOpen(false)}>
                  {l.label}
                </Link>
              ))}
              <RoleSwitcher onNavigate={() => setOpen(false)} />
              <Link href="/batches" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
                Book a class
              </Link>
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
