"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { batches as defaultBatches, teachers as defaultTeachers, batchesClash } from "@/lib/data";
import { calculateRefund } from "@/lib/refund";
import { validateCoupon } from "@/lib/coupons";
import { validateStudentInput } from "@/lib/validate";

const StoreContext = createContext(null);
// Store only UI favourites in localStorage; auth session lives in a signed httpOnly cookie.
const PREFS_KEY = "melodia-prefs-v2";
// Used on deployed serverless hosts (e.g. Vercel) where the project folder is read-only.
const DEPLOY_KEY = "melodia-deploy-v1";

function nextId(list, prefix) {
  const maxNum = list.reduce((max, item) => {
    const n = parseInt(String(item.id).replace(prefix, ""), 10);
    return Number.isNaN(n) ? max : Math.max(max, n);
  }, prefix === "BK-" ? 1000 : 0);
  return prefix + (maxNum + 1);
}

export function StoreProvider({ children }) {
  const [favorites, setFavorites] = useState([]);
  const [user, setUser] = useState(null);
  const [teachers, setTeachers] = useState(defaultTeachers);
  const [batches, setBatches] = useState(defaultBatches);
  const [bookings, setBookings] = useState([]);
  const [attendance, setAttendanceState] = useState({});
  const [waitlist, setWaitlist] = useState([]);
  const [makeups, setMakeups] = useState([]);
  const [ephemeral, setEphemeral] = useState(false);
  const [ready, setReady] = useState(false);
  const [dbError, setDbError] = useState("");

  const loadAll = useCallback(async () => {
    try {
      // Check verified session cookie on the server first.
      const [meRes, tRes, bRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/teachers", { cache: "no-store" }),
        fetch("/api/batches", { cache: "no-store" }),
      ]);
      const [meData, tData, bData] = await Promise.all([
        meRes.json(),
        tRes.json(),
        bRes.json(),
      ]);

      const currentUser = meData.user || null;
      setUser(currentUser);

      if (tData.teachers) setTeachers(tData.teachers);
      if (bData.batches) setBatches(bData.batches);

      if (!currentUser) {
        setBookings([]);
        setAttendanceState({});
        setWaitlist([]);
        setMakeups([]);
        setDbError("");
        return;
      }

      const [bkRes, attRes, wRes, mRes] = await Promise.all([
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/attendance", { cache: "no-store" }),
        fetch("/api/waitlist", { cache: "no-store" }),
        fetch("/api/makeups", { cache: "no-store" }),
      ]);
      const [bkData, attData, wData, mData] = await Promise.all([
        bkRes.json(),
        attRes.json(),
        wRes.json(),
        mRes.json(),
      ]);

      const isEphemeral = bkData.storage === "ephemeral";
      setEphemeral(isEphemeral);

      if (isEphemeral) {
        try {
          const saved = localStorage.getItem(DEPLOY_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed.teachers) setTeachers(parsed.teachers);
            if (parsed.batches) setBatches(parsed.batches);
            if (parsed.bookings) setBookings(parsed.bookings);
            if (parsed.attendance) setAttendanceState(parsed.attendance);
            if (parsed.waitlist) setWaitlist(parsed.waitlist);
            if (parsed.makeups) setMakeups(parsed.makeups);
            setDbError("");
            return;
          }
        } catch {}
      }

      if (bkRes.ok && bkData.bookings) setBookings(bkData.bookings);
      if (attRes.ok && attData.attendance) setAttendanceState(attData.attendance);
      if (wRes.ok && wData.waitlist) setWaitlist(wData.waitlist);
      if (mRes.ok && mData.makeups) setMakeups(mData.makeups);
      setDbError("");
    } catch (err) {
      setDbError(err.message || "Could not connect to backend API.");
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.favorites)) setFavorites(parsed.favorites);
      }
    } catch {}
    loadAll().finally(() => setReady(true));
  }, [loadAll]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ favorites }));
    } catch {}
  }, [favorites, ready]);

  // Persist domain state in localStorage when running on a read-only serverless host.
  useEffect(() => {
    if (!ready || !ephemeral || !user) return;
    try {
      localStorage.setItem(
        DEPLOY_KEY,
        JSON.stringify({ teachers, batches, bookings, attendance, waitlist, makeups })
      );
    } catch {}
  }, [ready, ephemeral, user, teachers, batches, bookings, attendance, waitlist, makeups]);

  const seatsTaken = (batchId) => {
    if (ephemeral && bookings.length > 0) {
      return bookings.filter(
        (b) => b.batchId === batchId && b.status !== "Cancelled" && b.status !== "Refunded"
      ).length;
    }
    return batches.find((b) => b.id === batchId)?.booked ?? 0;
  };

  const refreshBatches = async () => {
    if (ephemeral) return;
    try {
      const res = await fetch("/api/batches", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.batches) setBatches(data.batches);
    } catch {}
  };

  const login = async (payload) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) return { error: json.error || "Login failed." };
      await loadAll();
      return { user: json.user };
    } catch {
      return { error: "Network error during login." };
    }
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    setUser(null);
    setBookings([]);
    setAttendanceState({});
    setWaitlist([]);
    setMakeups([]);
  };

  const addBooking = async (data) => {
    if (ephemeral) {
      if (!user || user.role !== "student") {
        return { error: "Only logged-in students can book classes." };
      }
      const { valid, errors, clean } = validateStudentInput({
        student: data.student || user.name,
        email: user.email,
        phone: data.phone,
      });
      if (!valid) return { error: Object.values(errors)[0] || "Invalid student details." };

      const targetBatch = batches.find((b) => b.id === data.batchId);
      if (!targetBatch) return { error: "Selected batch was not found." };
      if (seatsTaken(data.batchId) >= targetBatch.seats) {
        return { error: "This batch is now full. Please join the waitlist instead." };
      }

      const cleanEmail = clean.email.toLowerCase();
      const myBookings = bookings.filter((b) => b.email.trim().toLowerCase() === cleanEmail);
      const activeMine = myBookings.filter((b) => b.status !== "Cancelled" && b.status !== "Refunded");

      if (activeMine.some((b) => b.batchId === data.batchId)) {
        return { error: "You already have an active booking for this batch." };
      }
      if (data.status === "Trial") {
        if (targetBatch.level !== "Beginner") {
          return { error: "Free trial is only available for beginner batches." };
        }
        if (myBookings.some((b) => b.batchId === data.batchId && b.status === "Trial")) {
          return { error: "You have already used your free trial for this batch." };
        }
      }

      const clash = activeMine.find((b) => {
        const existingBatch = batches.find((item) => item.id === b.batchId);
        return batchesClash(targetBatch, existingBatch);
      });
      if (clash) {
        const clashBatch = batches.find((item) => item.id === clash.batchId);
        return { error: `Schedule clashes with ${clashBatch.title} (${clashBatch.days}, ${clashBatch.time}).` };
      }

      const isTrial = data.status === "Trial";
      const fee = isTrial ? 0 : targetBatch.fee;
      let discount = 0;
      let appliedCoupon = "";
      if (!isTrial && data.coupon) {
        const check = validateCoupon(data.coupon, fee, clean.email, bookings);
        if (!check.valid) return { error: check.error };
        discount = check.discount;
        appliedCoupon = check.code;
      }

      const discountedFee = Math.max(0, fee - discount);
      const gst = Math.round(discountedFee * 0.18);
      const total = discountedFee + gst;
      const isPayLater = !isTrial && data.method === "Pay later";
      const isPartial = !isTrial && !isPayLater && Boolean(data.instalment);
      const paidAmount = isTrial || isPayLater ? 0 : isPartial ? Math.round(total / 2) : total;
      const dueAmount = Math.max(0, total - paidAmount);

      const booking = {
        id: nextId(bookings, "BK-"),
        batchId: data.batchId,
        student: clean.student,
        email: clean.email,
        phone: clean.phone,
        bookedOn: new Date().toISOString().slice(0, 10),
        fee,
        discount,
        coupon: appliedCoupon,
        gst,
        amount: total,
        paidAmount,
        dueAmount,
        refundAmount: 0,
        payments: paidAmount > 0 ? [{ amount: paidAmount, date: new Date().toISOString().slice(0, 10), method: data.method }] : [],
        method: isTrial ? "Free trial" : data.method,
        status: isTrial ? "Trial" : isPayLater ? "Pending" : isPartial ? "Partial" : "Paid",
      };

      setBookings((prev) => [booking, ...prev]);
      return booking;
    }

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) return { error: json.error || "Booking failed." };

      setBookings((prev) => [json.booking, ...prev]);
      await refreshBatches();
      return json.booking;
    } catch {
      return { error: "Network error while saving booking." };
    }
  };

  const joinWaitlist = async (data) => {
    if (ephemeral) {
      if (!user || user.role !== "student") {
        return { error: "Only logged-in students can join the waitlist." };
      }
      const { valid, errors, clean } = validateStudentInput({
        student: data.student || user.name,
        email: user.email,
        phone: data.phone,
      });
      if (!valid) return { error: Object.values(errors)[0] || "Invalid student details." };

      const emailLower = clean.email.toLowerCase();
      const alreadyBooked = bookings.some(
        (b) =>
          b.batchId === data.batchId &&
          b.email.trim().toLowerCase() === emailLower &&
          b.status !== "Cancelled" &&
          b.status !== "Refunded"
      );
      if (alreadyBooked) return { error: "You already have an active booking for this batch." };

      const alreadyWaiting = waitlist.some(
        (w) => w.batchId === data.batchId && w.email.trim().toLowerCase() === emailLower
      );
      if (alreadyWaiting) return { error: "This email is already on the waitlist for this batch." };

      const position = waitlist.filter((w) => w.batchId === data.batchId).length + 1;
      const entry = {
        id: nextId(waitlist, "WL-"),
        batchId: data.batchId,
        student: clean.student,
        email: clean.email,
        phone: clean.phone,
        joinedOn: new Date().toISOString().slice(0, 10),
        position,
      };
      setWaitlist((prev) => [...prev, entry]);
      return { entry, position };
    }

    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) return { error: json.error || "Could not join waitlist." };

      setWaitlist((prev) => [...prev, json.entry]);
      return json;
    } catch {
      return { error: "Network error while joining waitlist." };
    }
  };

  const markPaid = async (id) => {
    if (ephemeral) {
      const today = new Date().toISOString().slice(0, 10);
      setBookings((prev) =>
        prev.map((b) => {
          if (b.id !== id) return b;
          const prevPaid = typeof b.paidAmount === "number" ? b.paidAmount : 0;
          const remaining = typeof b.dueAmount === "number" ? b.dueAmount : Math.max(0, b.amount - prevPaid);
          const method = b.method === "Pay later" ? "UPI" : b.method;
          const history = Array.isArray(b.payments) ? [...b.payments] : [];
          if (remaining > 0) history.push({ amount: remaining, date: today, method });
          return {
            ...b,
            status: "Paid",
            paidAmount: prevPaid + remaining,
            dueAmount: 0,
            method,
            payments: history,
          };
        })
      );
      return { ok: true };
    }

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
          ? {
              ...b,
              status: "Paid",
              paidAmount: json.paidAmount,
              dueAmount: 0,
              method: json.method,
              payments: json.payments || b.payments,
            }
          : b
      )
    );
    return json;
  };

  const cancelBooking = async (id) => {
    if (ephemeral) {
      const target = bookings.find((b) => b.id === id);
      if (!target) return { error: "Booking not found." };
      const batch = batches.find((b) => b.id === target.batchId);
      const { refundAmount } = calculateRefund(target, batch);
      const nextStatus = refundAmount > 0 ? "Refunded" : "Cancelled";

      const waitIdx = waitlist.findIndex((w) => w.batchId === target.batchId);
      let promotedBooking = null;
      if (waitIdx !== -1 && batch) {
        const promoted = waitlist[waitIdx];
        setWaitlist((prev) => prev.filter((_, idx) => idx !== waitIdx));
        const gst = Math.round(batch.fee * 0.18);
        const total = batch.fee + gst;
        promotedBooking = {
          id: nextId(bookings, "BK-"),
          batchId: batch.id,
          student: promoted.student,
          email: promoted.email,
          phone: promoted.phone,
          bookedOn: new Date().toISOString().slice(0, 10),
          fee: batch.fee,
          discount: 0,
          coupon: "",
          gst,
          amount: total,
          paidAmount: 0,
          dueAmount: total,
          refundAmount: 0,
          method: "Pay later",
          status: "Pending",
        };
      }

      setBookings((prev) => {
        const updated = prev.map((b) =>
          b.id === id ? { ...b, status: nextStatus, refundAmount } : b
        );
        return promotedBooking ? [promotedBooking, ...updated] : updated;
      });
      return { ok: true, id, status: nextStatus, refundAmount, promotedBooking };
    }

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

    if (!ephemeral) {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, date, value: finalVal }),
      });
      if (!res.ok) return;
    }

    setAttendanceState((prev) => {
      const forBooking = { ...(prev[bookingId] || {}) };
      if (!finalVal) delete forBooking[date];
      else forBooking[date] = finalVal;
      return { ...prev, [bookingId]: forBooking };
    });
  };

  const addReview = async ({ teacherId: targetTeacherId, stars, text }) => {
    if (ephemeral) {
      if (!user || user.role !== "student") {
        return { error: "Only logged-in students can post reviews." };
      }
      const cleanEmail = user.email.toLowerCase();
      const hasBooking = bookings.some((b) => {
        if (b.status === "Cancelled" || b.status === "Refunded") return false;
        if (b.email.trim().toLowerCase() !== cleanEmail) return false;
        const batch = batches.find((item) => item.id === b.batchId);
        return batch?.teacherId === targetTeacherId;
      });
      if (!hasBooking) {
        return { error: "Only students with an active booking for this teacher can post a review." };
      }
      const review = {
        id: "REV-" + crypto.randomUUID().slice(0, 8),
        teacherId: targetTeacherId,
        name: user.name,
        email: user.email,
        stars: Number(stars),
        text: text.trim(),
        createdOn: new Date().toISOString().slice(0, 10),
      };
      setTeachers((prev) =>
        prev.map((t) =>
          t.id === targetTeacherId ? { ...t, reviews: [review, ...(t.reviews || [])] } : t
        )
      );
      return review;
    }

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teacherId: targetTeacherId, stars, text }),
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
    if (ephemeral) {
      const exists = makeups.some(
        (m) => m.bookingId === data.bookingId && m.sessionDate === data.sessionDate
      );
      if (exists) return { error: "A make-up request already exists for this session." };
      const makeup = {
        id: "MK-" + crypto.randomUUID().slice(0, 8),
        bookingId: data.bookingId,
        batchId: data.batchId,
        student: user?.name || data.student,
        sessionDate: data.sessionDate,
        reason: String(data.reason || "").trim() || "Missed regular session",
        status: "Pending",
        requestedOn: new Date().toISOString().slice(0, 10),
      };
      setMakeups((prev) => [makeup, ...prev]);
      return makeup;
    }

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
    if (!ephemeral) {
      const res = await fetch("/api/makeups", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) return { error: "Only admin can update make-up requests." };
    }
    setMakeups((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    return { ok: true };
  };

  const reset = async () => {
    if (ephemeral) {
      try {
        localStorage.removeItem(DEPLOY_KEY);
      } catch {}
    }
    await loadAll();
  };

  const toggleFavorite = (id) =>
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const reviews = teachers.flatMap((t) => t.reviews || []);

  return (
    <StoreContext.Provider
      value={{
        user,
        role: user?.role || "guest",
        teacherId: user?.teacherId || "",
        studentEmail: user?.email || "",
        favorites,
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
        login,
        logout,
        addBooking,
        joinWaitlist,
        toggleFavorite,
        addReview,
        markPaid,
        cancelBooking,
        setAttendance,
        requestMakeup,
        updateMakeupStatus,
        reset,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
