"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/StoreProvider";

export default function LoginPage() {
  const router = useRouter();
  const { user, login, logout } = useStore();

  const [mode, setMode] = useState("login"); // "login" | "register"
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const res = await login({ ...form, mode });
    setSubmitting(false);

    if (res?.error) {
      setError(res.error);
      return;
    }

    const role = res.user?.role;
    router.push(role === "admin" ? "/dashboard" : role === "teacher" ? "/attendance" : "/");
  };

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Melodia login</h1>
          <p>Sign in with your student, teacher, or admin account, or register as a new student.</p>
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

          <div className="row-between wrap">
            <h2 className="h3 m0">{mode === "login" ? "Sign in" : "Student registration"}</h2>
            <button
              type="button"
              className="link small btn-link"
              onClick={() => {
                setMode((m) => (m === "login" ? "register" : "login"));
                setError("");
              }}
            >
              {mode === "login" ? "New student? Register" : "Already have an account? Sign in"}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="form" noValidate>
            {mode === "register" && (
              <label>
                Full name
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Priya Sharma"
                />
              </label>
            )}

            <label>
              Email
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder={mode === "register" ? "At least 4 characters" : "Enter your password"}
              />
            </label>

            {error && <p className="text-danger small m0">{error}</p>}

            <button className="btn btn-primary btn-block" disabled={submitting}>
              {submitting
                ? "Please wait…"
                : mode === "login"
                ? "Sign in"
                : "Create student account"}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
