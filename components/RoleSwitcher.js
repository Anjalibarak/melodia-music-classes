"use client";

import { teachers } from "@/lib/data";
import { useStore } from "./StoreProvider";

// Demo role switcher (no real login; used to preview Student, Teacher and Admin views).
export default function RoleSwitcher() {
  const { role, setRole, teacherId, setTeacherId } = useStore();

  return (
    <div className="role-switcher">
      <select
        aria-label="Select role"
        value={role}
        onChange={(e) => setRole(e.target.value)}
      >
        <option value="student">Role: Student</option>
        <option value="teacher">Role: Teacher</option>
        <option value="admin">Role: Admin</option>
      </select>
      {role === "teacher" && (
        <select
          aria-label="Select teacher"
          value={teacherId}
          onChange={(e) => setTeacherId(e.target.value)}
        >
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      )}
    </div>
  );
}
