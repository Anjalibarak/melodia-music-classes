"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/components/StoreProvider";

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { teachers, user, loginStudent, registerStudent, loginPortal, logout } = useStore();

  const initialPortal = params.get("portal");
  const [tab, setTab] = useState(
    initialPortal === "teacher" || initialPortal === "admin" ? initialPortal : "student"
  );
  const [mode, setMode] = useState("login"); // "login" | "register" for student tab

  const [studentForm, setStudentForm] = useState({ name: "", email: "", password: "" });
  const [teacherId, setTeacherId] = useState(teachers[0]?.id || "aarav-mehta");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const p = params.get("portal");
    if (p === "student" || p === "teacher" || p === "admin") {
      setTab(p);
      setError("");
    }
  }, [params]);

  const switchTab = (next) => {
    setTab(next);
    setPin("");
    setError("");
  };

  const handleStudentSubmit = (e) => {
    e.preventDefault();
    setError("");
    const res =
      mode === "register"
        ? registerStudent(studentForm)
        : loginStudent({ email: studentForm.email, password: studentForm.password });
    if (res?.error) {
      setError(res.error);
      return;
    }
    router.push("/bookings");
  };

  const handlePortalSubmit = (e) => {
    e.preventDefault();
    setError("");
    const res = loginPortal({ role: tab, pin, teacherId });
    if (res?.error) {
      setError(res.error);
      return;
    }
    router.push(tab === "admin" ? "/dashboard" : "/attendance");
  };

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Portal login</h1>
          <p>Sign in as a student, or enter the security PIN to open the Teacher or Admin portal.</p>
        </div>
      </section>

      <section className="container section-sm">
        <div className="login-box panel card-body">
          {user && (
            <div className="login-banner row-between wrap">
              <span className="small">
                Signed in as <strong>{user.name}</strong> ({user.role})
              </span>
              <button type="button" className="btn btn-outline btn-xs" onClick={logout}>
                Logout
              </button>
            </div>
          )}

          <div className="login-tabs">
            <button
              type="button"
              className={`login-tab ${tab === "student" ? "on" : ""}`}
              onClick={() => switchTab("student")}
            >
              Student
            </button>
            <button
              type="button"
              className={`login-tab ${tab === "teacher" ? "on" : ""}`}
              onClick={() => switchTab("teacher")}
            >
              Teacher PIN
            </button>
            <button
              type="button"
              className={`login-tab ${tab === "admin" ? "on" : ""}`}
              onClick={() => switchTab("admin")}
            >
              Admin PIN
            </button>
          </div>

          {tab === "student" && (
            <form onSubmit={handleStudentSubmit} className="form" noValidate>
              <div className="row-between wrap">
                <h2 className="h3 m0">{mode === "login" ? "Student login" : "Create student account"}</h2>
                <button
                  type="button"
                  className="link small btn-link"
                  onClick={() => {
                    setMode((m) => (m === "login" ? "register" : "login"));
                    setError("");
                  }}
                >
                  {mode === "login" ? "New student? Register" : "Already registered? Login"}
                </button>
              </div>

              {mode === "register" && (
                <label>
                  Full name
                  <input
                    value={studentForm.name}
                    onChange={(e) => setStudentForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Priya Sharma"
                  />
                </label>
              )}

              <label>
                Email
                <input
                  type="email"
                  value={studentForm.email}
                  onChange={(e) => setStudentForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="you@example.com"
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={studentForm.password}
                  onChange={(e) => setStudentForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder={mode === "register" ? "At least 4 characters" : "Enter password"}
                />
              </label>

              {error && <p className="text-danger small m0">{error}</p>}

              <button className="btn btn-primary btn-block">
                {mode === "login" ? "Sign in as Student" : "Register & Sign in"}
              </button>

              <div className="login-hint small muted">
                Demo student: <strong>priya@example.com</strong> / password: <strong>melodia123</strong>
              </div>
            </form>
          )}

          {tab === "teacher" && (
            <form onSubmit={handlePortalSubmit} className="form" noValidate>
              <h2 className="h3 m0">Teacher portal access</h2>
              <p className="muted small m0">
                Choose your teacher profile and enter the Teacher Security PIN to mark attendance and review make-up requests.
              </p>

              <label>
                Teacher
                <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>{t.name} ({t.instrument})</option>
                  ))}
                </select>
              </label>

              <label>
                Teacher security PIN
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter security PIN"
                />
              </label>

              {error && <p className="text-danger small m0">{error}</p>}

              <button className="btn btn-primary btn-block">Unlock Teacher Portal</button>
            </form>
          )}

          {tab === "admin" && (
            <form onSubmit={handlePortalSubmit} className="form" noValidate>
              <h2 className="h3 m0">Admin portal access</h2>
              <p className="muted small m0">
                Enter the Admin Security PIN to open the Payments dashboard, all bookings, and attendance controls.
              </p>

              <label>
                Admin security PIN
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter admin PIN"
                />
              </label>

              {error && <p className="text-danger small m0">{error}</p>}

              <button className="btn btn-primary btn-block">Unlock Admin Portal</button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
