"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "./StoreProvider";

const allLinks = [
  { href: "/", label: "Home", roles: ["student", "teacher", "admin"] },
  { href: "/teachers", label: "Teachers", roles: ["student", "teacher", "admin"] },
  { href: "/batches", label: "Batches", roles: ["student", "teacher", "admin"] },
  { href: "/bookings", label: "My Bookings", roles: ["student"] },
  { href: "/learn", label: "Learn", roles: ["student", "teacher", "admin"] },
  { href: "/attendance", label: "Attendance", roles: ["teacher", "admin"] },
  { href: "/dashboard", label: "Payments", roles: ["admin"] },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useStore();
  const [open, setOpen] = useState(false);

  // Hide the main navbar inside the (auth) route group (/login).
  if (pathname.startsWith("/login")) return null;

  const currentRole = user?.role || "guest";
  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const links = user ? allLinks.filter((l) => l.roles.includes(currentRole)) : [];

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    router.push("/login");
  };

  const badgeLabel =
    user?.role === "admin"
      ? "Admin"
      : user?.role === "teacher"
      ? `Teacher: ${user.name.split(" ")[0]}`
      : user
      ? `Student: ${user.name.split(" ")[0]}`
      : "";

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
              <div className="role-switcher">
                <span className="badge badge-soft">{badgeLabel}</span>
                <button type="button" className="btn btn-ghost btn-xs" onClick={handleLogout}>
                  Logout
                </button>
              </div>
              {user.role === "student" && (
                <Link href="/batches" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
                  Book a class
                </Link>
              )}
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
