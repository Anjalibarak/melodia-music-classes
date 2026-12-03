"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { batches as defaultBatches, teachers as defaultTeachers, batchesClash } from "@/lib/data";
import { defaultStudents, verifyPortalPin } from "@/lib/auth";
import { calculateRefund } from "@/lib/refund";
import { validateCoupon } from "@/lib/coupons";
import { validateStudentInput } from "@/lib/validate";

const StoreContext = createContext(null);
// Keep UI preferences (logged-in portal user, student accounts, email filter, saved teachers) in localStorage.
const PREFS_KEY = "melodia-prefs-v1";
// Used on deployed serverless hosts (e.g. Vercel) where the project folder is read-only.
const DEPLOY_KEY = "melodia-deploy-v1";

const defaultPrefs = {
  user: null, // { role: "student" | "teacher" | "admin", name, email?, teacherId? }
  studentAccounts: defaultStudents,
  role: "student",
  teacherId: defaultTeachers[0].id,
  studentEmail: "",
  favorites: [],
};

function nextId(list, prefix) {
  const maxNum = list.reduce((max, item) => {
    const n = parseInt(String(item.id).replace(prefix, ""), 10);
    return Number.isNaN(n) ? max : Math.max(max, n);
  }, prefix === "BK-" ? 1000 : 0);
  return prefix + (maxNum + 1);
}

export function StoreProvider({ children }) {
  const [prefs, setPrefs] = useState(defaultPrefs);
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

      if (!tRes.ok) throw new Error(tData.error || "Could not load data.");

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

  // Persist domain state in localStorage when running on a read-only serverless host.
  useEffect(() => {
    if (!ready || !ephemeral) return;
    try {
      localStorage.setItem(
        DEPLOY_KEY,
        JSON.stringify({ teachers, batches, bookings, attendance, waitlist, makeups })
      );
    } catch {}
  }, [ready, ephemeral, teachers, batches, bookings, attendance, waitlist, makeups]);

  // Always derive live seats taken from loaded bookings so counts stay accurate everywhere.
  const seatsTaken = (batchId) => {
    if (bookings.length > 0) {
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

  const addBooking = async (data) => {
    if (ephemeral) {
      const { valid, errors, clean } = validateStudentInput(data);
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
        return { error: "This email already has an active booking for this batch." };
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
        method: isTrial ? "Free trial" : data.method,
        status: isTrial ? "Trial" : isPayLater ? "Pending" : isPartial ? "Partial" : "Paid",
      };

      setBookings((prev) => [booking, ...prev]);
      setPrefs((p) => ({ ...p, studentEmail: clean.email }));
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
      setPrefs((p) => ({ ...p, studentEmail: data.email.trim() }));
      await refreshBatches();
      return json.booking;
    } catch {
      return { error: "Network error while saving booking." };
    }
  };

  const joinWaitlist = async (data) => {
    if (ephemeral) {
      const { valid, errors, clean } = validateStudentInput(data);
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

      const entry = {
        id: nextId(waitlist, "WL-"),
        batchId: data.batchId,
        student: clean.student,
        email: clean.email,
        phone: clean.phone,
        joinedOn: new Date().toISOString().slice(0, 10),
      };
      const position = waitlist.filter((w) => w.batchId === data.batchId).length + 1;
      setWaitlist((prev) => [...prev, entry]);
      setPrefs((p) => ({ ...p, studentEmail: clean.email }));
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
      setPrefs((p) => ({ ...p, studentEmail: data.email.trim() }));
      return json;
    } catch {
      return { error: "Network error while joining waitlist." };
    }
  };

  const markPaid = async (id) => {
    if (ephemeral) {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                status: "Paid",
                paidAmount: b.amount,
                dueAmount: 0,
                method: b.method === "Pay later" ? "UPI" : b.method,
              }
            : b
        )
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
          ? { ...b, status: "Paid", paidAmount: json.paidAmount, dueAmount: 0, method: json.method }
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

  const addReview = async ({ teacherId: targetTeacherId, name, email, stars, text }) => {
    if (ephemeral) {
      const cleanEmail = String(email || "").trim().toLowerCase();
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
        id: Date.now(),
        teacherId: targetTeacherId,
        name: name.trim(),
        email: email.trim(),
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
    if (ephemeral) {
      const exists = makeups.some(
        (m) => m.bookingId === data.bookingId && m.sessionDate === data.sessionDate
      );
      if (exists) return { error: "A make-up request already exists for this session." };
      const makeup = {
        id: "MK-" + (makeups.length + 1),
        bookingId: data.bookingId,
        batchId: data.batchId,
        student: data.student,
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
      if (!res.ok) return;
    }
    setMakeups((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
  };

  const reset = async () => {
    if (ephemeral) {
      try {
        localStorage.removeItem(DEPLOY_KEY);
      } catch {}
    }
    await loadAll();
  };

  const setStudentEmail = (studentEmail) => setPrefs((p) => ({ ...p, studentEmail }));
  const setRole = (role) => setPrefs((p) => ({ ...p, role }));
  const setTeacherId = (teacherId) => setPrefs((p) => ({ ...p, teacherId }));

  const loginStudent = ({ email, password }) => {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPass = String(password || "");
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail) || !cleanPass) {
      return { error: "Please enter your email and password." };
    }
    const accounts = prefs.studentAccounts || defaultStudents;
    const found = accounts.find((a) => a.email.trim().toLowerCase() === cleanEmail);
    if (!found || found.password !== cleanPass) {
      return { error: "Invalid email or password. Try registering if you are a new student." };
    }
    const nextUser = { role: "student", name: found.name, email: found.email };
    setPrefs((p) => ({
      ...p,
      user: nextUser,
      role: "student",
      studentEmail: found.email,
    }));
    return { user: nextUser };
  };

  const registerStudent = ({ name, email, password }) => {
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim();
    const cleanPass = String(password || "");
    if (!cleanName) return { error: "Please enter your full name." };
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return { error: "Please enter a valid email address." };
    if (cleanPass.length < 4) return { error: "Password must be at least 4 characters." };

    const accounts = prefs.studentAccounts || defaultStudents;
    if (accounts.some((a) => a.email.trim().toLowerCase() === cleanEmail.toLowerCase())) {
      return { error: "An account with this email already exists. Please sign in instead." };
    }
    const newAccount = { name: cleanName, email: cleanEmail, password: cleanPass };
    const nextUser = { role: "student", name: cleanName, email: cleanEmail };
    setPrefs((p) => ({
      ...p,
      studentAccounts: [...accounts, newAccount],
      user: nextUser,
      role: "student",
      studentEmail: cleanEmail,
    }));
    return { user: nextUser };
  };

  const loginPortal = ({ role: portalRole, pin, teacherId: chosenTeacherId }) => {
    const check = verifyPortalPin(portalRole, pin);
    if (!check.ok) return { error: check.error };

    if (portalRole === "teacher") {
      const t = teachers.find((item) => item.id === chosenTeacherId) || teachers[0];
      const nextUser = { role: "teacher", teacherId: t.id, name: t.name };
      setPrefs((p) => ({
        ...p,
        user: nextUser,
        role: "teacher",
        teacherId: t.id,
      }));
      return { user: nextUser };
    }

    const nextUser = { role: "admin", name: "Admin" };
    setPrefs((p) => ({
      ...p,
      user: nextUser,
      role: "admin",
    }));
    return { user: nextUser };
  };

  const logout = () =>
    setPrefs((p) => ({
      ...p,
      user: null,
      role: "student",
    }));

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
        loginStudent,
        registerStudent,
        loginPortal,
        logout,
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
