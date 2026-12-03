"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { batches as defaultBatches, teachers as defaultTeachers } from "@/lib/data";

const StoreContext = createContext(null);
// Keep only UI preferences (role, teacher picker, email filter, saved teachers) in localStorage.
const PREFS_KEY = "melodia-prefs-v1";

const defaultPrefs = {
  // Demo role switcher state only (there is no real login/authentication).
  role: "student",
  teacherId: defaultTeachers[0].id,
  studentEmail: "",
  favorites: [],
};

export function StoreProvider({ children }) {
  const [prefs, setPrefs] = useState(defaultPrefs);
  const [teachers, setTeachers] = useState(defaultTeachers);
  const [batches, setBatches] = useState(defaultBatches);
  const [bookings, setBookings] = useState([]);
  const [attendance, setAttendanceState] = useState({});
  const [waitlist, setWaitlist] = useState([]);
  const [makeups, setMakeups] = useState([]);
  const [ready, setReady] = useState(false);
  const [dbError, setDbError] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [tRes, bRes, bkRes, attRes, wRes, mRes] = await Promise.all([
        fetch("/api/teachers", { cache: "no-store" }),
        fetch("/api/batches", { cache: "no-store" }),
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/attendance", { cache: "no-store" }),
        fetch("/api/waitlist", { cache: "no-store" }),
        fetch("/api/makeups", { cache: "no-store" }),
      ]);

      const [tData, bData, bkData, attData, wData, mData] = await Promise.all([
        tRes.json(),
        bRes.json(),
        bkRes.json(),
        attRes.json(),
        wRes.json(),
        mRes.json(),
      ]);

      if (!tRes.ok) throw new Error(tData.error || "Could not load database.");

      if (tData.teachers) setTeachers(tData.teachers);
      if (bData.batches) setBatches(bData.batches);
      if (bkData.bookings) setBookings(bkData.bookings);
      if (attData.attendance) setAttendanceState(attData.attendance);
      if (wData.waitlist) setWaitlist(wData.waitlist);
      if (mData.makeups) setMakeups(mData.makeups);
      setDbError("");
    } catch (err) {
      setDbError(err.message || "Could not connect to backend API.");
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY);
      if (saved) setPrefs({ ...defaultPrefs, ...JSON.parse(saved) });
    } catch {}
    loadAll().finally(() => setReady(true));
  }, [loadAll]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {}
  }, [prefs, ready]);

  // Live seats taken comes from SQL COUNT on /api/batches (or falls back to active bookings).
  const seatsTaken = (batchId) => {
    const batch = batches.find((b) => b.id === batchId);
    if (typeof batch?.booked === "number") return batch.booked;
    return bookings.filter(
      (b) => b.batchId === batchId && b.status !== "Cancelled" && b.status !== "Refunded"
    ).length;
  };

  const refreshBatches = async () => {
    try {
      const res = await fetch("/api/batches", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.batches) setBatches(data.batches);
    } catch {}
  };

  const addBooking = async (data) => {
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) return { error: json.error || "Booking failed." };

      setBookings((prev) => [json.booking, ...prev]);
      setPrefs((p) => ({ ...p, studentEmail: data.email.trim() }));
      await refreshBatches();
      return json.booking;
    } catch {
      return { error: "Network error while saving booking." };
    }
  };

  const joinWaitlist = async (data) => {
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) return { error: json.error || "Could not join waitlist." };

      setWaitlist((prev) => [...prev, json.entry]);
      setPrefs((p) => ({ ...p, studentEmail: data.email.trim() }));
      return json;
    } catch {
      return { error: "Network error while joining waitlist." };
    }
  };

  const markPaid = async (id) => {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "pay" }),
    });
    const json = await res.json();
    if (!res.ok) return { error: json.error };

    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? { ...b, status: "Paid", paidAmount: json.paidAmount, dueAmount: 0, method: json.method }
          : b
      )
    );
    return json;
  };

  const cancelBooking = async (id) => {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    const json = await res.json();
    if (!res.ok) return { error: json.error };

    setBookings((prev) => {
      const updated = prev.map((b) =>
        b.id === id ? { ...b, status: json.status, refundAmount: json.refundAmount } : b
      );
      return json.promotedBooking ? [json.promotedBooking, ...updated] : updated;
    });

    if (json.promotedBooking) {
      const wRes = await fetch("/api/waitlist", { cache: "no-store" });
      const wJson = await wRes.json();
      if (wRes.ok && wJson.waitlist) setWaitlist(wJson.waitlist);
    }
    await refreshBatches();
    return json;
  };

  const setAttendance = async (bookingId, date, value) => {
    const current = attendance[bookingId]?.[date];
    const finalVal = !value || current === value ? null : value;

    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, date, value: finalVal }),
    });
    if (!res.ok) return;

    setAttendanceState((prev) => {
      const forBooking = { ...(prev[bookingId] || {}) };
      if (!finalVal) delete forBooking[date];
      else forBooking[date] = finalVal;
      return { ...prev, [bookingId]: forBooking };
    });
  };

  const addReview = async ({ teacherId: targetTeacherId, name, email, stars, text }) => {
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teacherId: targetTeacherId, name, email, stars, text }),
      });
      const json = await res.json();
      if (!res.ok) return { error: json.error || "Could not post review." };

      setTeachers((prev) =>
        prev.map((t) =>
          t.id === targetTeacherId
            ? { ...t, reviews: [json.review, ...(t.reviews || [])] }
            : t
        )
      );
      return json.review;
    } catch {
      return { error: "Network error while saving review." };
    }
  };

  const requestMakeup = async (data) => {
    const res = await fetch("/api/makeups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) return { error: json.error };
    setMakeups((prev) => [json.makeup, ...prev]);
    return json.makeup;
  };

  const updateMakeupStatus = async (id, status) => {
    const res = await fetch("/api/makeups", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) return;
    setMakeups((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
  };

  const setStudentEmail = (studentEmail) => setPrefs((p) => ({ ...p, studentEmail }));
  const setRole = (role) => setPrefs((p) => ({ ...p, role }));
  const setTeacherId = (teacherId) => setPrefs((p) => ({ ...p, teacherId }));
  const toggleFavorite = (id) =>
    setPrefs((p) => {
      const exists = p.favorites.includes(id);
      return {
        ...p,
        favorites: exists ? p.favorites.filter((x) => x !== id) : [...p.favorites, id],
      };
    });

  // Expose all reviews flattened from teachers so existing components keep working seamlessly.
  const reviews = teachers.flatMap((t) => t.reviews || []);

  return (
    <StoreContext.Provider
      value={{
        ...prefs,
        teachers,
        batches,
        bookings,
        attendance,
        waitlist,
        makeups,
        reviews,
        ready,
        dbError,
        seatsTaken,
        addBooking,
        joinWaitlist,
        setStudentEmail,
        setRole,
        setTeacherId,
        toggleFavorite,
        addReview,
        markPaid,
        cancelBooking,
        setAttendance,
        requestMakeup,
        updateMakeupStatus,
        reset: loadAll,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
