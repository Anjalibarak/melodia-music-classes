"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { batches } from "@/lib/data";

const StoreContext = createContext(null);
const KEY = "melodia-store-v1";

const seed = {
  bookings: [
    { id: "BK-1001", batchId: "b1", student: "Priya Sharma", email: "priya@example.com", phone: "98xxxxxx01", bookedOn: "2026-11-18", amount: 9600, status: "Paid", method: "UPI" },
    { id: "BK-1002", batchId: "b6", student: "Priya Sharma", email: "priya@example.com", phone: "98xxxxxx01", bookedOn: "2026-11-21", amount: 8000, status: "Paid", method: "Card" },
    { id: "BK-1003", batchId: "b3", student: "Arjun Nair", email: "arjun@example.com", phone: "98xxxxxx02", bookedOn: "2026-11-24", amount: 6400, status: "Pending", method: "Pay later" },
    { id: "BK-1004", batchId: "b8", student: "Ishaan Gupta", email: "ishaan@example.com", phone: "98xxxxxx03", bookedOn: "2026-11-26", amount: 9900, status: "Paid", method: "Net banking" },
  ],
  // attendance[bookingId][date] = "present" | "absent"
  attendance: {
    "BK-1001": { "2026-12-07": "present", "2026-12-09": "present", "2026-12-14": "absent" },
    "BK-1002": { "2026-12-09": "present", "2026-12-12": "present" },
  },
};

export function StoreProvider({ children }) {
  const [state, setState] = useState(seed);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setState(JSON.parse(saved));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state, ready]);

  const seatsTaken = (batchId) => {
    const base = batches.find((b) => b.id === batchId)?.booked ?? 0;
    // seed bookings are already counted in the base numbers; cancelled/refunded bookings free their seat
    const inactive = (b) => b.status === "Cancelled" || b.status === "Refunded";
    const isSeed = (b) => seed.bookings.some((s) => s.id === b.id);
    const mine = state.bookings.filter((b) => b.batchId === batchId);
    const added = mine.filter((b) => !isSeed(b) && !inactive(b)).length;
    const released = mine.filter((b) => isSeed(b) && inactive(b)).length;
    return Math.max(0, base + added - released);
  };

  const addBooking = (data) => {
    const id = "BK-" + Date.now().toString().slice(-6);
    const booking = { id, bookedOn: new Date().toISOString().slice(0, 10), ...data };
    setState((s) => ({ ...s, bookings: [booking, ...s.bookings] }));
    return booking;
  };

  const markPaid = (id) =>
    setState((s) => ({
      ...s,
      bookings: s.bookings.map((b) => (b.id === id ? { ...b, status: "Paid", method: b.method === "Pay later" ? "UPI" : b.method } : b)),
    }));

  const cancelBooking = (id) =>
    setState((s) => ({
      ...s,
      bookings: s.bookings.map((b) => (b.id === id ? { ...b, status: b.status === "Paid" ? "Refunded" : "Cancelled" } : b)),
    }));

  const setAttendance = (bookingId, date, value) =>
    setState((s) => {
      const forBooking = { ...(s.attendance[bookingId] || {}) };
      if (forBooking[date] === value) delete forBooking[date];
      else forBooking[date] = value;
      return { ...s, attendance: { ...s.attendance, [bookingId]: forBooking } };
    });

  const reset = () => setState(seed);

  return (
    <StoreContext.Provider value={{ ...state, ready, seatsTaken, addBooking, markPaid, cancelBooking, setAttendance, reset }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
