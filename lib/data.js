export const instruments = ["All", "Piano", "Guitar", "Violin", "Drums", "Vocals", "Flute"];

export const teachers = [
  {
    id: "aarav-mehta",
    name: "Aarav Mehta",
    instrument: "Piano",
    color: "#0f766e",
    experience: 12,
    students: 380,
    price: 1200,
    languages: ["English", "Hindi"],
    availability: ["Mon", "Wed", "Sat"],
    bio: "Trinity-certified concert pianist who loves making classical and contemporary piano approachable for every age. Specialises in grade exam preparation and sight-reading.",
    specialties: ["Classical", "Trinity Grades", "Jazz Chords"],
    reviews: [
      { name: "Priya S.", stars: 5, text: "Aarav breaks down sight-reading so clearly. My grade 2 prep felt effortless." },
      { name: "Devika R.", stars: 5, text: "Very patient with finger posture and rhythm. Great feedback every week." },
      { name: "Karan M.", stars: 5, text: "Went from zero piano background to playing full chord progressions in a month." },
    ],
  },
  {
    id: "sara-dsouza",
    name: "Sara D'Souza",
    instrument: "Guitar",
    color: "#115e59",
    experience: 8,
    students: 290,
    price: 900,
    languages: ["English", "Konkani"],
    availability: ["Tue", "Thu", "Sun"],
    bio: "Acoustic and electric guitarist, session musician and songwriter. Teaches chords, fingerstyle and lead guitar with a song-first approach.",
    specialties: ["Acoustic", "Fingerstyle", "Rock Lead"],
    reviews: [
      { name: "Arjun N.", stars: 5, text: "Learning through real songs kept me hooked from the very first week." },
      { name: "Neha K.", stars: 5, text: "Barre chords finally clicked after Sara showed me the wrist angle trick." },
      { name: "Siddharth P.", stars: 4, text: "Fun, structured sessions with clear practice tabs after class." },
    ],
  },
  {
    id: "rohan-iyer",
    name: "Rohan Iyer",
    instrument: "Violin",
    color: "#134e4a",
    experience: 15,
    students: 210,
    price: 1400,
    languages: ["English", "Tamil"],
    availability: ["Mon", "Fri"],
    bio: "Carnatic and Western violinist with orchestra experience. Focuses on posture, bowing technique and expressive tone from day one.",
    specialties: ["Carnatic", "Western Classical", "Orchestra Prep"],
    reviews: [
      { name: "Ananya V.", stars: 5, text: "His focus on bowing and ear training fixed my tone within three classes." },
      { name: "Vikram S.", stars: 5, text: "Deep knowledge of both Carnatic gamakas and Western notation." },
      { name: "Meghna T.", stars: 5, text: "Strict on basics in the best way—my daughter loves her violin lessons." },
    ],
  },
  {
    id: "meera-kapoor",
    name: "Meera Kapoor",
    instrument: "Vocals",
    color: "#0d9488",
    experience: 10,
    students: 420,
    price: 1000,
    languages: ["English", "Hindi", "Punjabi"],
    availability: ["Tue", "Wed", "Sat"],
    bio: "Hindustani classical and Bollywood vocalist. Helps students find their natural voice through breathing, riyaaz and performance coaching.",
    specialties: ["Hindustani", "Bollywood", "Breath Control"],
    reviews: [
      { name: "Riya G.", stars: 5, text: "Her morning riyaaz warmups expanded my vocal range noticeably." },
      { name: "Tanvi B.", stars: 5, text: "Warm, encouraging teacher who makes singing in front of a group comfortable." },
      { name: "Harsh D.", stars: 4, text: "Great mix of classical alankaars and contemporary Bollywood melodies." },
    ],
  },
  {
    id: "kabir-singh",
    name: "Kabir Singh",
    instrument: "Drums",
    color: "#155e75",
    experience: 9,
    students: 160,
    price: 1100,
    languages: ["English", "Hindi"],
    availability: ["Thu", "Sat"],
    bio: "Touring drummer who teaches groove, timing and rudiments. Students learn to play along with real tracks within their first month.",
    specialties: ["Rock", "Funk Grooves", "Rudiments"],
    reviews: [
      { name: "Ishaan G.", stars: 5, text: "Playing along to backing tracks from week two made practice exciting." },
      { name: "Rohan L.", stars: 4, text: "Solid metronome drills and clear stick-control tips." },
      { name: "Zoya A.", stars: 5, text: "High energy classes—my timing improved faster than I expected." },
    ],
  },
  {
    id: "ananya-rao",
    name: "Ananya Rao",
    instrument: "Flute",
    color: "#1e40af",
    experience: 7,
    students: 140,
    price: 850,
    languages: ["English", "Kannada"],
    availability: ["Sun", "Wed"],
    bio: "Bansuri and Western concert flute teacher. Calm, patient lessons focused on tone, breath and melody.",
    specialties: ["Bansuri", "Concert Flute", "Ragas"],
    reviews: [
      { name: "Mira J.", stars: 5, text: "Finally got a clean sound on the bansuri in just two sessions." },
      { name: "Omkar K.", stars: 5, text: "Very calm pace and easy-to-follow breath exercises." },
      { name: "Nikhil S.", stars: 4, text: "Thoughtful guidance on finger placement and simple ragas." },
    ],
  },
];

export const batches = [
  { id: "b1", teacherId: "aarav-mehta", title: "Piano Foundations", level: "Beginner", days: "Mon · Wed", time: "5:00 – 6:00 PM", mode: "Online", sessions: 12, seats: 8, booked: 5, fee: 9600, start: "2026-11-16" },
  { id: "b2", teacherId: "aarav-mehta", title: "Grade 3 Exam Prep", level: "Intermediate", days: "Sat", time: "10:00 – 11:30 AM", mode: "Studio", sessions: 10, seats: 6, booked: 6, fee: 11000, start: "2026-12-12" },
  { id: "b3", teacherId: "sara-dsouza", title: "Guitar in 30 Days", level: "Beginner", days: "Tue · Thu", time: "6:30 – 7:30 PM", mode: "Online", sessions: 8, seats: 10, booked: 4, fee: 6400, start: "2026-12-08" },
  { id: "b4", teacherId: "sara-dsouza", title: "Fingerstyle Masterclass", level: "Advanced", days: "Sun", time: "4:00 – 5:30 PM", mode: "Studio", sessions: 6, seats: 6, booked: 2, fee: 7200, start: "2026-12-13" },
  { id: "b5", teacherId: "rohan-iyer", title: "Violin First Steps", level: "Beginner", days: "Mon · Fri", time: "4:00 – 5:00 PM", mode: "Studio", sessions: 12, seats: 6, booked: 3, fee: 13200, start: "2026-12-07" },
  { id: "b6", teacherId: "meera-kapoor", title: "Bollywood Singing", level: "Beginner", days: "Wed · Sat", time: "7:00 – 8:00 PM", mode: "Online", sessions: 10, seats: 12, booked: 9, fee: 8000, start: "2026-11-25" },
  { id: "b7", teacherId: "meera-kapoor", title: "Hindustani Classical", level: "Intermediate", days: "Tue", time: "6:00 – 7:30 PM", mode: "Studio", sessions: 8, seats: 8, booked: 5, fee: 9600, start: "2026-12-08" },
  { id: "b8", teacherId: "kabir-singh", title: "Groove & Rhythm", level: "Beginner", days: "Thu · Sat", time: "5:30 – 6:30 PM", mode: "Studio", sessions: 10, seats: 5, booked: 1, fee: 9900, start: "2026-12-10" },
  { id: "b9", teacherId: "ananya-rao", title: "Bansuri Basics", level: "Beginner", days: "Sun", time: "9:00 – 10:00 AM", mode: "Online", sessions: 8, seats: 10, booked: 6, fee: 5800, start: "2026-12-13" },
];

export { batchesClash } from "./clash";

export const getTeacher = (id) => teachers.find((t) => t.id === id);

export const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

// Compute average star rating and total review count from a teacher's reviews.
export function getTeacherStats(teacher, extraReviews = []) {
  const list = [...(teacher?.reviews || []), ...extraReviews];
  const count = list.length;
  const avg = count ? list.reduce((sum, r) => sum + r.stars, 0) / count : 0;
  return { list, count, rating: Math.round(avg * 10) / 10 };
}

export const formatINR = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });

export const formatDate = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

// Generate dated sessions for a batch, starting from its start date and following its weekdays.
const dayIndex = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
export function batchSessions(batch) {
  const wanted = batch.days.split("·").map((d) => dayIndex[d.trim()]);
  const out = [];
  const d = new Date(batch.start + "T00:00:00");
  while (out.length < batch.sessions) {
    if (wanted.includes(d.getDay())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      out.push(`${y}-${m}-${day}`);
    }
    d.setDate(d.getDate() + 1);
  }
  return out;
}
