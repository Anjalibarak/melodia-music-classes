import Link from "next/link";
import TeacherCard from "@/components/TeacherCard";
import { teachers } from "@/lib/data";

const features = [
  { icon: "👩‍🏫", title: "Teacher profiles", text: "Browse verified teachers, their experience, specialties, ratings and fees before you book." },
  { icon: "📚", title: "Batch booking", text: "Join small group batches with fixed schedules. See live seat availability and book in seconds." },
  { icon: "✅", title: "Attendance", text: "Every session is tracked. See attendance percentage and class history for each batch." },
  { icon: "💳", title: "Payment dashboard", text: "Track paid and pending fees, download receipts and settle dues from one dashboard." },
];

const instrumentsRow = [
  ["🎹", "Piano"], ["🎸", "Guitar"], ["🎻", "Violin"], ["🎤", "Vocals"], ["🥁", "Drums"], ["🪈", "Flute"],
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-glow" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">🎶 Live music classes · Online & in-studio</span>
            <h1>
              Find your sound with <span className="grad-text">expert music teachers</span>
            </h1>
            <p className="lead">
              Book instrument learning sessions in small batches. Track attendance, manage payments and grow from your
              first note to your first stage performance.
            </p>
            <div className="row-gap">
              <Link href="/batches" className="btn btn-primary btn-lg">Explore batches</Link>
              <Link href="/teachers" className="btn btn-white btn-lg">Meet the teachers</Link>
            </div>
            <div className="hero-stats">
              <div><strong>1,600+</strong><span>Students</span></div>
              <div><strong>6</strong><span>Instruments</span></div>
              <div><strong>4.9★</strong><span>Avg. rating</span></div>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-card float-a">
              <span className="avatar lg" style={{ background: teachers[0].gradient }}>🎹</span>
              <div>
                <strong>Piano Foundations</strong>
                <div className="small muted">Mon · Wed · 5:00 PM</div>
              </div>
              <span className="pill pill-ok">3 seats left</span>
            </div>
            <div className="hero-card float-b">
              <div className="small muted">Attendance this month</div>
              <div className="big-num">92%</div>
              <div className="progress"><div style={{ width: "92%" }} /></div>
            </div>
            <div className="hero-card float-c">
              <span className="success-dot">✓</span>
              <div>
                <strong>Payment received</strong>
                <div className="small muted">₹9,600 · via UPI</div>
              </div>
            </div>
            <div className="hero-disc">♫</div>
          </div>
        </div>
      </section>

      <section className="container instruments-strip">
        {instrumentsRow.map(([e, n]) => (
          <Link key={n} href={`/teachers?instrument=${n}`} className="instrument-chip">
            <span>{e}</span>{n}
          </Link>
        ))}
      </section>

      <section className="section container">
        <div className="section-head">
          <span className="eyebrow">Everything in one place</span>
          <h2>Built for students, parents and teachers</h2>
        </div>
        <div className="grid grid-4">
          {features.map((f) => (
            <div key={f.title} className="card feature">
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p className="muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section container">
        <div className="section-head row-between wrap">
          <div>
            <span className="eyebrow">Top rated</span>
            <h2>Learn from the best</h2>
          </div>
          <Link href="/teachers" className="btn btn-outline">All teachers →</Link>
        </div>
        <div className="grid grid-3">
          {teachers.slice(0, 3).map((t) => (
            <TeacherCard key={t.id} t={t} />
          ))}
        </div>
      </section>

      <section className="section container">
        <div className="section-head center">
          <span className="eyebrow">How it works</span>
          <h2>Start learning in 3 simple steps</h2>
        </div>
        <div className="grid grid-3 steps-grid">
          {[
            ["1", "Pick a teacher", "Compare profiles, read reviews and choose the teacher that fits your style."],
            ["2", "Book a batch", "Select a schedule that works for you and reserve your seat instantly."],
            ["3", "Learn & track", "Attend classes, track attendance and manage payments from your dashboard."],
          ].map(([n, h, p]) => (
            <div key={n} className="how">
              <div className="how-num">{n}</div>
              <h3>{h}</h3>
              <p className="muted">{p}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container">
        <div className="cta">
          <div>
            <h2>Ready to play your first song?</h2>
            <p>New batches start every week. Seats are limited to keep classes small.</p>
          </div>
          <Link href="/batches" className="btn btn-white btn-lg">Book a batch</Link>
        </div>
      </section>
    </>
  );
}
