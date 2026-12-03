"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { batches, batchesClash, teachers } from "@/lib/data";
import { calculateRefund } from "@/lib/refund";
import { validateCoupon } from "@/lib/coupons";

const StoreContext = createContext(null);
// Bumped key so old seed data without fee/gst fields does not clash.
const KEY = "melodia-store-v2";

function nextBookingId(bookings) {
  const maxNum = bookings.reduce((max, b) => {
    const n = parseInt(String(b.id).replace("BK-", ""), 10);
    return Number.isNaN(n) ? max : Math.max(max, n);
  }, 1000);
  return "BK-" + (maxNum + 1);
}

// Helper to build a seed booking with matching fee, 18% GST and total amount.
function seedBooking(id, batchId, student, email, phone, bookedOn, status, method) {
  const fee = batches.find((b) => b.id === batchId)?.fee || 0;
  const gst = Math.round(fee * 0.18);
  const amount = fee + gst;
  const paidAmount = status === "Paid" ? amount : 0;
  const dueAmount = status === "Paid" ? 0 : amount;
  return {
    id,
    batchId,
    student,
    email,
    phone,
    bookedOn,
    fee,
    discount: 0,
    coupon: "",
    gst,
    amount,
    paidAmount,
    dueAmount,
    refundAmount: 0,
    status,
    method,
  };
}

const seed = {
  // Demo role switcher state only (there is no real login/authentication).
  role: "student",
  teacherId: teachers[0].id,
  studentEmail: "",
  bookings: [
    // b1 (5 booked / 8 seats)
    seedBooking("BK-1001", "b1", "Priya Sharma", "priya@example.com", "9810000001", "2026-10-18", "Paid", "UPI"),
    seedBooking("BK-1002", "b1", "Aditi Verma", "aditi@example.com", "9810000002", "2026-10-22", "Paid", "Card"),
    seedBooking("BK-1003", "b1", "Rahul Menon", "rahul@example.com", "9810000003", "2026-11-02", "Paid", "UPI"),
    seedBooking("BK-1004", "b1", "Sneha Kulkarni", "sneha@example.com", "9810000004", "2026-11-05", "Paid", "Net banking"),
    seedBooking("BK-1005", "b1", "Karan Malhotra", "karan@example.com", "9810000005", "2026-11-10", "Pending", "Pay later"),
    // b2 (6 booked / 6 seats - full)
    seedBooking("BK-1006", "b2", "Tanvi Bhatia", "tanvi@example.com", "9810000006", "2026-10-25", "Paid", "Card"),
    seedBooking("BK-1007", "b2", "Devika Rao", "devika@example.com", "9810000007", "2026-11-03", "Paid", "UPI"),
    seedBooking("BK-1008", "b2", "Zoya Khan", "zoya@example.com", "9810000008", "2026-11-08", "Paid", "UPI"),
    seedBooking("BK-1009", "b2", "Omkar Joshi", "omkar@example.com", "9810000009", "2026-11-12", "Paid", "Net banking"),
    seedBooking("BK-1010", "b2", "Ira Deshmukh", "ira@example.com", "9810000010", "2026-11-15", "Paid", "Card"),
    seedBooking("BK-1011", "b2", "Yash Tiwari", "yash@example.com", "9810000011", "2026-11-19", "Paid", "UPI"),
    // b3 (4 booked / 10 seats)
    seedBooking("BK-1012", "b3", "Arjun Nair", "arjun@example.com", "9810000012", "2026-11-24", "Pending", "Pay later"),
    seedBooking("BK-1013", "b3", "Neha Kapoor", "neha@example.com", "9810000013", "2026-11-14", "Paid", "UPI"),
    seedBooking("BK-1014", "b3", "Siddharth Patel", "siddharth@example.com", "9810000014", "2026-11-18", "Paid", "Card"),
    seedBooking("BK-1015", "b3", "Mira Jain", "mira@example.com", "9810000015", "2026-11-21", "Paid", "UPI"),
    // b4 (2 booked / 6 seats)
    seedBooking("BK-1016", "b4", "Neil D'Costa", "neil@example.com", "9810000016", "2026-11-17", "Paid", "Card"),
    seedBooking("BK-1017", "b4", "Kavya Reddy", "kavya@example.com", "9810000017", "2026-11-20", "Pending", "Pay later"),
    // b5 (3 booked / 6 seats)
    seedBooking("BK-1018", "b5", "Ananya Venkat", "ananya.v@example.com", "9810000018", "2026-10-29", "Paid", "Net banking"),
    seedBooking("BK-1019", "b5", "Vikram Sen", "vikram@example.com", "9810000019", "2026-11-06", "Paid", "UPI"),
    seedBooking("BK-1020", "b5", "Meghna Thomas", "meghna@example.com", "9810000020", "2026-11-11", "Paid", "Card"),
    // b6 (9 booked / 12 seats)
    seedBooking("BK-1021", "b6", "Priya Sharma", "priya@example.com", "9810000001", "2026-11-21", "Paid", "Card"),
    seedBooking("BK-1022", "b6", "Riya Gupta", "riya@example.com", "9810000022", "2026-10-20", "Paid", "UPI"),
    seedBooking("BK-1023", "b6", "Harsh Dubey", "harsh@example.com", "9810000023", "2026-10-24", "Paid", "UPI"),
    seedBooking("BK-1024", "b6", "Sanya Arora", "sanya@example.com", "9810000024", "2026-11-01", "Paid", "Net banking"),
    seedBooking("BK-1025", "b6", "Kabir Sethi", "kabir.s@example.com", "9810000025", "2026-11-04", "Paid", "UPI"),
    seedBooking("BK-1026", "b6", "Pooja Hegde", "pooja@example.com", "9810000026", "2026-11-07", "Paid", "Card"),
    seedBooking("BK-1027", "b6", "Nikhil Sharma", "nikhil@example.com", "9810000027", "2026-11-13", "Pending", "Pay later"),
    seedBooking("BK-1028", "b6", "Diya Chatterjee", "diya@example.com", "9810000028", "2026-11-16", "Paid", "UPI"),
    seedBooking("BK-1029", "b6", "Aryan Bansal", "aryan@example.com", "9810000029", "2026-11-22", "Paid", "UPI"),
    // b7 (5 booked / 8 seats)
    seedBooking("BK-1030", "b7", "Shruti Iyer", "shruti@example.com", "9810000030", "2026-11-05", "Paid", "Net banking"),
    seedBooking("BK-1031", "b7", "Varun Khanna", "varun@example.com", "9810000031", "2026-11-09", "Paid", "UPI"),
    seedBooking("BK-1032", "b7", "Esha Roy", "esha@example.com", "9810000032", "2026-11-12", "Paid", "Card"),
    seedBooking("BK-1033", "b7", "Pranav Nambiar", "pranav@example.com", "9810000033", "2026-11-15", "Pending", "Pay later"),
    seedBooking("BK-1034", "b7", "Nandini Bose", "nandini@example.com", "9810000034", "2026-11-23", "Paid", "UPI"),
    // b8 (1 booked / 5 seats)
    seedBooking("BK-1035", "b8", "Ishaan Gupta", "ishaan@example.com", "9810000035", "2026-11-26", "Paid", "Net banking"),
    // b9 (6 booked / 10 seats)
    seedBooking("BK-1036", "b9", "Rohan Lal", "rohan.l@example.com", "9810000036", "2026-10-30", "Paid", "UPI"),
    seedBooking("BK-1037", "b9", "Gauri Pawar", "gauri@example.com", "9810000037", "2026-11-04", "Paid", "Card"),
    seedBooking("BK-1038", "b9", "Tushar Saxena", "tushar@example.com", "9810000038", "2026-11-09", "Paid", "UPI"),
    seedBooking("BK-1039", "b9", "Kritika Sinha", "kritika@example.com", "9810000039", "2026-11-14", "Paid", "Net banking"),
    seedBooking("BK-1040", "b9", "Aman Bedi", "aman@example.com", "9810000040", "2026-11-19", "Pending", "Pay later"),
    seedBooking("BK-1041", "b9", "Lavanya Pillai", "lavanya@example.com", "9810000041", "2026-11-27", "Paid", "UPI"),
  ],
  waitlist: [],
  reviews: [],
  favorites: [],
  makeups: [],
  // attendance[bookingId][date] = "present" | "absent"
  attendance: {
    "BK-1001": { "2026-11-16": "present", "2026-11-18": "present", "2026-11-23": "absent", "2026-11-25": "present" },
    "BK-1002": { "2026-11-16": "present", "2026-11-18": "absent", "2026-11-23": "present" },
    "BK-1021": { "2026-11-25": "present", "2026-11-28": "present" },
  },
};

export function StoreProvider({ children }) {
  const [state, setState] = useState(seed);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setState({ ...seed, ...JSON.parse(saved) });
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state, ready]);

  // Every active booking represents one taken seat.
  const seatsTaken = (batchId) =>
    state.bookings.filter(
      (b) => b.batchId === batchId && b.status !== "Cancelled" && b.status !== "Refunded"
    ).length;

  const addBooking = (data) => {
    const email = data.email.trim().toLowerCase();
    const targetBatch = batches.find((b) => b.id === data.batchId);
    if (!targetBatch) return { error: "Selected batch was not found." };

    const activeForEmail = state.bookings.filter(
      (b) =>
        b.email.trim().toLowerCase() === email &&
        b.status !== "Cancelled" &&
        b.status !== "Refunded"
    );

    if (activeForEmail.some((b) => b.batchId === data.batchId)) {
      return { error: "This email already has an active booking for this batch." };
    }

    if (data.status === "Trial") {
      if (targetBatch.level !== "Beginner") {
        return { error: "Free trial is only available for beginner batches." };
      }
      const hadTrial = state.bookings.some(
        (b) =>
          b.batchId === data.batchId &&
          b.email.trim().toLowerCase() === email &&
          b.status === "Trial"
      );
      if (hadTrial) {
        return { error: "You have already used your free trial for this batch." };
      }
    }

    // Block if another active batch for the same student overlaps on days and time.
    const clash = activeForEmail.find((b) => {
      const existingBatch = batches.find((item) => item.id === b.batchId);
      return batchesClash(targetBatch, existingBatch);
    });
    if (clash) {
      const clashBatch = batches.find((item) => item.id === clash.batchId);
      return {
        error: `Schedule clashes with ${clashBatch.title} (${clashBatch.days}, ${clashBatch.time}).`,
      };
    }

    if (data.coupon) {
      const couponRes = validateCoupon(data.coupon, targetBatch.fee, email, state.bookings);
      if (!couponRes.valid) return { error: couponRes.error };
    }

    if (seatsTaken(data.batchId) >= targetBatch.seats) {
      return { error: "This batch is now full. Please join the waitlist instead." };
    }

    const id = nextBookingId(state.bookings);
    const total = data.amount ?? 0;
    const paidAmount =
      typeof data.paidAmount === "number"
        ? data.paidAmount
        : data.status === "Paid"
        ? total
        : 0;
    const dueAmount =
      typeof data.dueAmount === "number" ? data.dueAmount : Math.max(0, total - paidAmount);

    const booking = {
      id,
      bookedOn: new Date().toISOString().slice(0, 10),
      discount: 0,
      coupon: "",
      refundAmount: 0,
      ...data,
      paidAmount,
      dueAmount,
    };
    setState((s) => ({
      ...s,
      studentEmail: data.email.trim(),
      bookings: [booking, ...s.bookings],
    }));
    return booking;
  };

  const joinWaitlist = (data) => {
    const email = data.email.trim().toLowerCase();
    const alreadyBooked = state.bookings.some(
      (b) =>
        b.batchId === data.batchId &&
        b.email.trim().toLowerCase() === email &&
        b.status !== "Cancelled" &&
        b.status !== "Refunded"
    );
    if (alreadyBooked) {
      return { error: "You already have an active booking for this batch." };
    }

    const alreadyWaiting = state.waitlist.some(
      (w) => w.batchId === data.batchId && w.email.trim().toLowerCase() === email
    );
    if (alreadyWaiting) {
      return { error: "This email is already on the waitlist for this batch." };
    }

    const entry = {
      id: "WL-" + (state.waitlist.length + 1),
      joinedOn: new Date().toISOString().slice(0, 10),
      ...data,
    };
    const forBatch = state.waitlist.filter((w) => w.batchId === data.batchId);
    setState((s) => ({
      ...s,
      studentEmail: data.email.trim(),
      waitlist: [...s.waitlist, entry],
    }));
    return { entry, position: forBatch.length + 1 };
  };

  const setStudentEmail = (studentEmail) =>
    setState((s) => ({ ...s, studentEmail }));

  const setRole = (role) =>
    setState((s) => ({ ...s, role }));

  const setTeacherId = (teacherId) =>
    setState((s) => ({ ...s, teacherId }));

  const toggleFavorite = (id) =>
    setState((s) => {
      const exists = s.favorites.includes(id);
      return {
        ...s,
        favorites: exists ? s.favorites.filter((x) => x !== id) : [...s.favorites, id],
      };
    });

  // Allow adding a review only if the email has an active booking with that teacher.
  const addReview = ({ teacherId: targetTeacherId, name, email, stars, text }) => {
    const cleanEmail = email.trim().toLowerCase();
    const hasBooking = state.bookings.some((b) => {
      if (b.status === "Cancelled" || b.status === "Refunded") return false;
      if (b.email.trim().toLowerCase() !== cleanEmail) return false;
      const batch = batches.find((item) => item.id === b.batchId);
      return batch?.teacherId === targetTeacherId;
    });
    if (!hasBooking) {
      return { error: "Only students with an active booking for this teacher can post a review." };
    }

    const review = {
      id: "REV-" + (state.reviews.length + 1),
      teacherId: targetTeacherId,
      name: name.trim(),
      email: email.trim(),
      stars: Number(stars),
      text: text.trim(),
      createdOn: new Date().toISOString().slice(0, 10),
    };
    setState((s) => ({ ...s, reviews: [review, ...s.reviews] }));
    return review;
  };

  const markPaid = (id) =>
    setState((s) => ({
      ...s,
      bookings: s.bookings.map((b) =>
        b.id === id
          ? {
              ...b,
              status: "Paid",
              paidAmount: b.amount,
              dueAmount: 0,
              method: b.method === "Pay later" ? "UPI" : b.method,
            }
          : b
      ),
    }));

  const cancelBooking = (id) =>
    setState((s) => {
      const target = s.bookings.find((b) => b.id === id);
      if (!target) return s;

      const batch = batches.find((b) => b.id === target.batchId);
      const { refundAmount } = calculateRefund(target, batch);
      const nextStatus = refundAmount > 0 ? "Refunded" : "Cancelled";

      const updatedBookings = s.bookings.map((b) =>
        b.id === id ? { ...b, status: nextStatus, refundAmount } : b
      );

      // Promote the first waitlisted student for this batch into a Pending booking.
      const firstIndex = s.waitlist.findIndex((w) => w.batchId === target.batchId);
      let nextWaitlist = s.waitlist;
      if (firstIndex !== -1 && batch) {
        const promoted = s.waitlist[firstIndex];
        nextWaitlist = s.waitlist.filter((_, idx) => idx !== firstIndex);
        const gst = Math.round(batch.fee * 0.18);
        const promotedBooking = {
          id: nextBookingId(updatedBookings),
          batchId: batch.id,
          student: promoted.student,
          email: promoted.email,
          phone: promoted.phone,
          bookedOn: new Date().toISOString().slice(0, 10),
          fee: batch.fee,
          discount: 0,
          coupon: "",
          gst,
          amount: batch.fee + gst,
          paidAmount: 0,
          dueAmount: batch.fee + gst,
          refundAmount: 0,
          status: "Pending",
          method: "Pay later",
        };
        updatedBookings.unshift(promotedBooking);
      }

      return { ...s, bookings: updatedBookings, waitlist: nextWaitlist };
    });

  const setAttendance = (bookingId, date, value) =>
    setState((s) => {
      const forBooking = { ...(s.attendance[bookingId] || {}) };
      if (!value || forBooking[date] === value) delete forBooking[date];
      else forBooking[date] = value;
      return { ...s, attendance: { ...s.attendance, [bookingId]: forBooking } };
    });

  const requestMakeup = ({ bookingId, batchId, student, sessionDate, reason }) => {
    const exists = state.makeups.some(
      (m) => m.bookingId === bookingId && m.sessionDate === sessionDate
    );
    if (exists) {
      return { error: "A make-up request already exists for this session." };
    }
    const item = {
      id: "MK-" + (state.makeups.length + 1),
      bookingId,
      batchId,
      student,
      sessionDate,
      reason: (reason || "").trim() || "Missed regular session",
      status: "Pending",
      requestedOn: new Date().toISOString().slice(0, 10),
    };
    setState((s) => ({ ...s, makeups: [item, ...s.makeups] }));
    return item;
  };

  const updateMakeupStatus = (id, status) =>
    setState((s) => ({
      ...s,
      makeups: s.makeups.map((m) => (m.id === id ? { ...m, status } : m)),
    }));

  const reset = () => setState(seed);

  return (
    <StoreContext.Provider
      value={{
        ...state,
        ready,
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
        reset,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
