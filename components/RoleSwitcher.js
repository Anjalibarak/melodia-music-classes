"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "./StoreProvider";

// Shows logged-in user/portal badge with Switch & Logout, or Login links when signed out.
export default function RoleSwitcher({ onNavigate }) {
  const router = useRouter();
  const { user, logout } = useStore();

  const handleLogout = () => {
    logout();
    if (onNavigate) onNavigate();
    router.push("/login");
  };

  if (!user) {
    return (
      <div className="role-switcher">
        <Link href="/login?portal=student" className="btn btn-outline btn-xs" onClick={onNavigate}>
          Student login
        </Link>
        <Link href="/login?portal=teacher" className="btn btn-ghost btn-xs" onClick={onNavigate}>
          Staff PIN
        </Link>
      </div>
    );
  }

  const label =
    user.role === "admin"
      ? "Admin"
      : user.role === "teacher"
      ? `Teacher: ${user.name.split(" ")[0]}`
      : `Student: ${user.name.split(" ")[0]}`;

  return (
    <div className="role-switcher">
      <Link href="/login" className="badge badge-soft" onClick={onNavigate} title="Switch portal">
        {label}
      </Link>
      <button type="button" className="btn btn-ghost btn-xs" onClick={handleLogout}>
        Logout
      </button>
    </div>
  );
}
