import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";
import { batches as baseBatches, teachers as baseTeachers } from "@/lib/data";

// Server-only JSON file store (uses db/data.json locally, falls back to /tmp on read-only hosts like Vercel).
const DB_PATH = path.join(process.cwd(), "db", "data.json");
const TMP_PATH = path.join(os.tmpdir(), "melodia-data.json");
let activePath = process.env.VERCEL || process.env.NETLIFY ? TMP_PATH : DB_PATH;

export function isEphemeralHost() {
  return activePath === TMP_PATH;
}

const seedReviews = {
  "aarav-mehta": [
    { id: 1, teacherId: "aarav-mehta", name: "Priya S.", email: "priya@example.com", stars: 5, text: "Aarav breaks down sight-reading so clearly. My grade 2 prep felt effortless.", createdOn: "2026-11-20" },
    { id: 2, teacherId: "aarav-mehta", name: "Devika R.", email: "devika@example.com", stars: 5, text: "Very patient with finger posture and rhythm. Great feedback every week.", createdOn: "2026-11-21" },
    { id: 3, teacherId: "aarav-mehta", name: "Karan M.", email: "karan@example.com", stars: 5, text: "Went from zero piano background to playing full chord progressions in a month.", createdOn: "2026-11-22" },
  ],
  "sara-dsouza": [
    { id: 4, teacherId: "sara-dsouza", name: "Arjun N.", email: "arjun@example.com", stars: 5, text: "Learning through real songs kept me hooked from the very first week.", createdOn: "2026-11-20" },
    { id: 5, teacherId: "sara-dsouza", name: "Neha K.", email: "neha@example.com", stars: 5, text: "Barre chords finally clicked after Sara showed me the wrist angle trick.", createdOn: "2026-11-21" },
    { id: 6, teacherId: "sara-dsouza", name: "Siddharth P.", email: "siddharth@example.com", stars: 4, text: "Fun, structured sessions with clear practice tabs after class.", createdOn: "2026-11-22" },
  ],
  "rohan-iyer": [
    { id: 7, teacherId: "rohan-iyer", name: "Ananya V.", email: "ananya.v@example.com", stars: 5, text: "His focus on bowing and ear training fixed my tone within three classes.", createdOn: "2026-11-20" },
    { id: 8, teacherId: "rohan-iyer", name: "Vikram S.", email: "vikram@example.com", stars: 5, text: "Deep knowledge of both Carnatic gamakas and Western notation.", createdOn: "2026-11-21" },
    { id: 9, teacherId: "rohan-iyer", name: "Meghna T.", email: "meghna@example.com", stars: 5, text: "Strict on basics in the best way—my daughter loves her violin lessons.", createdOn: "2026-11-22" },
  ],
  "meera-kapoor": [
    { id: 10, teacherId: "meera-kapoor", name: "Riya G.", email: "riya@example.com", stars: 5, text: "Her morning riyaaz warmups expanded my vocal range noticeably.", createdOn: "2026-11-20" },
    { id: 11, teacherId: "meera-kapoor", name: "Tanvi B.", email: "tanvi@example.com", stars: 5, text: "Warm, encouraging teacher who makes singing in front of a group comfortable.", createdOn: "2026-11-21" },
    { id: 12, teacherId: "meera-kapoor", name: "Harsh D.", email: "harsh@example.com", stars: 4, text: "Great mix of classical alankaars and contemporary Bollywood melodies.", createdOn: "2026-11-22" },
  ],
  "kabir-singh": [
    { id: 13, teacherId: "kabir-singh", name: "Ishaan G.", email: "ishaan@example.com", stars: 5, text: "Playing along to backing tracks from week two made practice exciting.", createdOn: "2026-11-20" },
    { id: 14, teacherId: "kabir-singh", name: "Rohan L.", email: "rohan.l@example.com", stars: 4, text: "Solid metronome drills and clear stick-control tips.", createdOn: "2026-11-21" },
    { id: 15, teacherId: "kabir-singh", name: "Zoya A.", email: "zoya@example.com", stars: 5, text: "High energy classes—my timing improved faster than I expected.", createdOn: "2026-11-22" },
  ],
  "ananya-rao": [
    { id: 16, teacherId: "ananya-rao", name: "Mira J.", email: "mira@example.com", stars: 5, text: "Finally got a clean sound on the bansuri in just two sessions.", createdOn: "2026-11-20" },
    { id: 17, teacherId: "ananya-rao", name: "Omkar K.", email: "omkar@example.com", stars: 5, text: "Very calm pace and easy-to-follow breath exercises.", createdOn: "2026-11-21" },
    { id: 18, teacherId: "ananya-rao", name: "Nikhil S.", email: "nikhil@example.com", stars: 4, text: "Thoughtful guidance on finger placement and simple ragas.", createdOn: "2026-11-22" },
  ],
};

function seedBooking(id, batchId, student, email, phone, bookedOn, status, method) {
  const fee = baseBatches.find((b) => b.id === batchId)?.fee || 0;
  const gst = Math.round(fee * 0.18);
  const amount = fee + gst;
  const paidAmount = status === "Paid" ? amount : 0;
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
    dueAmount: status === "Paid" ? 0 : amount,
    refundAmount: 0,
    payments: paidAmount > 0 ? [{ amount: paidAmount, date: bookedOn, method }] : [],
    status,
    method,
  };
}

function createSeedUsers() {
  // Hash demo passwords with bcryptjs instead of storing plain-text passwords or shared PINs.
  const studentHash = bcrypt.hashSync("student123", 8);
  const teacherHash = bcrypt.hashSync("teacher123", 8);
  const adminHash = bcrypt.hashSync("admin123", 8);

  return [
    { id: "usr-admin", role: "admin", name: "Melodia Admin", email: "admin@melodia.edu", passwordHash: adminHash },
    { id: "usr-t1", role: "teacher", teacherId: "aarav-mehta", name: "Aarav Mehta", email: "aarav@melodia.edu", passwordHash: teacherHash },
    { id: "usr-t2", role: "teacher", teacherId: "sara-dsouza", name: "Sara D'Souza", email: "sara@melodia.edu", passwordHash: teacherHash },
    { id: "usr-t3", role: "teacher", teacherId: "rohan-iyer", name: "Rohan Iyer", email: "rohan@melodia.edu", passwordHash: teacherHash },
    { id: "usr-t4", role: "teacher", teacherId: "meera-kapoor", name: "Meera Kapoor", email: "meera@melodia.edu", passwordHash: teacherHash },
    { id: "usr-t5", role: "teacher", teacherId: "kabir-singh", name: "Kabir Singh", email: "kabir@melodia.edu", passwordHash: teacherHash },
    { id: "usr-t6", role: "teacher", teacherId: "ananya-rao", name: "Ananya Rao", email: "ananya@melodia.edu", passwordHash: teacherHash },
    { id: "usr-s1", role: "student", name: "Priya Sharma", email: "priya@example.com", passwordHash: studentHash },
    { id: "usr-s2", role: "student", name: "Arjun Nair", email: "arjun@example.com", passwordHash: studentHash },
    { id: "usr-s3", role: "student", name: "Ishaan Gupta", email: "ishaan@example.com", passwordHash: studentHash },
  ];
}

function createSeedData() {
  return {
    users: createSeedUsers(),
    teachers: baseTeachers.map((t) => ({ ...t, reviews: seedReviews[t.id] || [] })),
    batches: baseBatches.map((b) => ({ ...b })),
    bookings: [
      seedBooking("BK-1001", "b1", "Priya Sharma", "priya@example.com", "9810000001", "2026-10-18", "Paid", "UPI"),
      seedBooking("BK-1002", "b1", "Aditi Verma", "aditi@example.com", "9810000002", "2026-10-22", "Paid", "Card"),
      seedBooking("BK-1003", "b1", "Rahul Menon", "rahul@example.com", "9810000003", "2026-11-02", "Paid", "UPI"),
      seedBooking("BK-1004", "b1", "Sneha Kulkarni", "sneha@example.com", "9810000004", "2026-11-05", "Paid", "Net banking"),
      seedBooking("BK-1005", "b1", "Karan Malhotra", "karan@example.com", "9810000005", "2026-11-10", "Pending", "Pay later"),
      seedBooking("BK-1006", "b2", "Tanvi Bhatia", "tanvi@example.com", "9810000006", "2026-10-25", "Paid", "Card"),
      seedBooking("BK-1007", "b2", "Devika Rao", "devika@example.com", "9810000007", "2026-11-03", "Paid", "UPI"),
      seedBooking("BK-1008", "b2", "Zoya Khan", "zoya@example.com", "9810000008", "2026-11-08", "Paid", "UPI"),
      seedBooking("BK-1009", "b2", "Omkar Joshi", "omkar@example.com", "9810000009", "2026-11-12", "Paid", "Net banking"),
      seedBooking("BK-1010", "b2", "Ira Deshmukh", "ira@example.com", "9810000010", "2026-11-15", "Paid", "Card"),
      seedBooking("BK-1011", "b2", "Yash Tiwari", "yash@example.com", "9810000011", "2026-11-19", "Paid", "UPI"),
      seedBooking("BK-1012", "b3", "Arjun Nair", "arjun@example.com", "9810000012", "2026-11-24", "Pending", "Pay later"),
      seedBooking("BK-1013", "b3", "Neha Kapoor", "neha@example.com", "9810000013", "2026-11-14", "Paid", "UPI"),
      seedBooking("BK-1014", "b3", "Siddharth Patel", "siddharth@example.com", "9810000014", "2026-11-18", "Paid", "Card"),
      seedBooking("BK-1015", "b3", "Mira Jain", "mira@example.com", "9810000015", "2026-11-21", "Paid", "UPI"),
      seedBooking("BK-1016", "b4", "Neil D'Costa", "neil@example.com", "9810000016", "2026-11-17", "Paid", "Card"),
      seedBooking("BK-1017", "b4", "Kavya Reddy", "kavya@example.com", "9810000017", "2026-11-20", "Pending", "Pay later"),
      seedBooking("BK-1018", "b5", "Ananya Venkat", "ananya.v@example.com", "9810000018", "2026-10-29", "Paid", "Net banking"),
      seedBooking("BK-1019", "b5", "Vikram Sen", "vikram@example.com", "9810000019", "2026-11-06", "Paid", "UPI"),
      seedBooking("BK-1020", "b5", "Meghna Thomas", "meghna@example.com", "9810000020", "2026-11-11", "Paid", "Card"),
      seedBooking("BK-1021", "b6", "Priya Sharma", "priya@example.com", "9810000001", "2026-11-21", "Paid", "Card"),
      seedBooking("BK-1022", "b6", "Riya Gupta", "riya@example.com", "9810000022", "2026-10-20", "Paid", "UPI"),
      seedBooking("BK-1023", "b6", "Harsh Dubey", "harsh@example.com", "9810000023", "2026-10-24", "Paid", "UPI"),
      seedBooking("BK-1024", "b6", "Sanya Arora", "sanya@example.com", "9810000024", "2026-11-01", "Paid", "Net banking"),
      seedBooking("BK-1025", "b6", "Kabir Sethi", "kabir.s@example.com", "9810000025", "2026-11-04", "Paid", "UPI"),
      seedBooking("BK-1026", "b6", "Pooja Hegde", "pooja@example.com", "9810000026", "2026-11-07", "Paid", "Card"),
      seedBooking("BK-1027", "b6", "Nikhil Sharma", "nikhil@example.com", "9810000027", "2026-11-13", "Pending", "Pay later"),
      seedBooking("BK-1028", "b6", "Diya Chatterjee", "diya@example.com", "9810000028", "2026-11-16", "Paid", "UPI"),
      seedBooking("BK-1029", "b6", "Aryan Bansal", "aryan@example.com", "9810000029", "2026-11-22", "Paid", "UPI"),
      seedBooking("BK-1030", "b7", "Shruti Iyer", "shruti@example.com", "9810000030", "2026-11-05", "Paid", "Net banking"),
      seedBooking("BK-1031", "b7", "Varun Khanna", "varun@example.com", "9810000031", "2026-11-09", "Paid", "UPI"),
      seedBooking("BK-1032", "b7", "Esha Roy", "esha@example.com", "9810000032", "2026-11-12", "Paid", "Card"),
      seedBooking("BK-1033", "b7", "Pranav Nambiar", "pranav@example.com", "9810000033", "2026-11-15", "Pending", "Pay later"),
      seedBooking("BK-1034", "b7", "Nandini Bose", "nandini@example.com", "9810000034", "2026-11-23", "Paid", "UPI"),
      seedBooking("BK-1035", "b8", "Ishaan Gupta", "ishaan@example.com", "9810000035", "2026-11-26", "Paid", "Net banking"),
      seedBooking("BK-1036", "b9", "Rohan Lal", "rohan.l@example.com", "9810000036", "2026-10-30", "Paid", "UPI"),
      seedBooking("BK-1037", "b9", "Gauri Pawar", "gauri@example.com", "9810000037", "2026-11-04", "Paid", "Card"),
      seedBooking("BK-1038", "b9", "Tushar Saxena", "tushar@example.com", "9810000038", "2026-11-09", "Paid", "UPI"),
      seedBooking("BK-1039", "b9", "Kritika Sinha", "kritika@example.com", "9810000039", "2026-11-14", "Paid", "Net banking"),
      seedBooking("BK-1040", "b9", "Aman Bedi", "aman@example.com", "9810000040", "2026-11-19", "Pending", "Pay later"),
      seedBooking("BK-1041", "b9", "Lavanya Pillai", "lavanya@example.com", "9810000041", "2026-11-27", "Paid", "UPI"),
    ],
    attendance: {
      "BK-1001": { "2026-11-16": "present", "2026-11-18": "present", "2026-11-23": "absent", "2026-11-25": "present" },
      "BK-1002": { "2026-11-16": "present", "2026-11-18": "absent", "2026-11-23": "present" },
      "BK-1021": { "2026-11-25": "present", "2026-11-28": "present" },
    },
    waitlist: [],
    makeups: [],
    progress: [
      {
        id: "PRG-1001",
        bookingId: "BK-1001",
        batchId: "b1",
        student: "Priya Sharma",
        topic: "C Major Scale & Hand Posture",
        rating: 5,
        remarks: "Steady tempo with both hands; practice left-hand arpeggios next.",
        date: "2026-11-25",
        addedBy: "Aarav Mehta",
      },
      {
        id: "PRG-1002",
        bookingId: "BK-1002",
        batchId: "b1",
        student: "Aditi Verma",
        topic: "Sight-Reading Basics",
        rating: 4,
        remarks: "Reads treble clef well; spend 10 mins daily on bass clef notes.",
        date: "2026-11-23",
        addedBy: "Aarav Mehta",
      },
      {
        id: "PRG-1003",
        bookingId: "BK-1021",
        batchId: "b6",
        student: "Priya Sharma",
        topic: "Breath Control & Alankaar 1-4",
        rating: 5,
        remarks: "Good pitch stability across octaves.",
        date: "2026-11-28",
        addedBy: "Meera Kapoor",
      },
    ],
    materials: [
      {
        id: "MAT-1001",
        batchId: "b1",
        title: "Week 1-3 Scales & Finger Exercises",
        type: "note",
        content: "Warm up for 10 minutes at 70 BPM: C major, G major, and F major 1-octave scales with relaxed wrists.",
        url: "",
        addedBy: "Aarav Mehta",
        createdOn: "2026-11-18",
      },
      {
        id: "MAT-1002",
        batchId: "b1",
        title: "Trinity Initial Sight-Reading Sheet (PDF)",
        type: "pdf",
        content: "Printable 4-bar sight-reading drills for daily practice.",
        url: "https://www.trinitycollege.com/resource/?id=6125",
        addedBy: "Aarav Mehta",
        createdOn: "2026-11-22",
      },
      {
        id: "MAT-1003",
        batchId: "b6",
        title: "Morning Riyaaz & Breathing Warmup",
        type: "video",
        content: "Follow this 12-minute tanpura warmup before every class.",
        url: "https://www.youtube.com/results?search_query=hindustani+vocal+riyaaz+tanpura+warmup",
        addedBy: "Meera Kapoor",
        createdOn: "2026-11-26",
      },
      {
        id: "MAT-1004",
        batchId: "b3",
        title: "Open Chords Chart (G, C, D, Em)",
        type: "note",
        content: "Focus on clean chord changes between G and C without muting the high E string.",
        url: "",
        addedBy: "Sara D'Souza",
        createdOn: "2026-11-24",
      },
    ],
  };
}

// Serialize file writes in memory so two requests cannot race on the last seat.
let writeQueue = Promise.resolve();

async function safeWrite(data) {
  const json = JSON.stringify(data, null, 2);
  try {
    await fs.mkdir(path.dirname(activePath), { recursive: true });
    await fs.writeFile(activePath, json, "utf8");
  } catch (err) {
    // Deployed serverless platforms (like Vercel) have a read-only project folder.
    if (err.code === "EROFS" || err.code === "EACCES" || err.code === "EPERM") {
      activePath = TMP_PATH;
      await fs.mkdir(path.dirname(activePath), { recursive: true });
      await fs.writeFile(activePath, json, "utf8");
    } else {
      throw err;
    }
  }
}

export async function readDb() {
  try {
    const raw = await fs.readFile(activePath, "utf8");
    const parsed = JSON.parse(raw);
    // Backfill seeded users, progress, or materials if an older data.json file exists on disk.
    let changed = false;
    if (!Array.isArray(parsed.users) || parsed.users.length === 0) {
      parsed.users = createSeedUsers();
      changed = true;
    }
    if (!Array.isArray(parsed.progress)) {
      parsed.progress = createSeedData().progress;
      changed = true;
    }
    if (!Array.isArray(parsed.materials)) {
      parsed.materials = createSeedData().materials;
      changed = true;
    }
    if (changed) await safeWrite(parsed);
    return parsed;
  } catch {
    const initial = createSeedData();
    await safeWrite(initial);
    return initial;
  }
}

export async function updateDb(fn) {
  const run = writeQueue.then(async () => {
    const db = await readDb();
    const result = await fn(db);
    await safeWrite(db);
    return result;
  });
  writeQueue = run.catch(() => {});
  return run;
}
