"use client";

import { useState } from "react";
import { instruments } from "@/lib/data";
import { useStore } from "@/components/StoreProvider";

const dayOptions = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CreateBatchModal({ onClose }) {
  const { user, teachers, createBatch } = useStore();
  const isAdmin = user?.role === "admin";
  const selfTeacher = teachers.find((t) => t.id === user?.teacherId) || teachers[0] || null;

  const [teacherMode, setTeacherMode] = useState("existing");
  const [selectedTeacherId, setSelectedTeacherId] = useState(selfTeacher?.id || "");
  const [teacherName, setTeacherName] = useState(selfTeacher?.name || user?.name || "");
  const [instrument, setInstrument] = useState(selfTeacher?.instrument || instruments[0]);
  const [experience, setExperience] = useState(selfTeacher?.experience || "");
  const [bio, setBio] = useState(selfTeacher?.bio || "");

  const [title, setTitle] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [selectedDays, setSelectedDays] = useState(["Mon", "Wed"]);
  const [time, setTime] = useState("5:00 – 6:00 PM");
  const [mode, setMode] = useState("Online");
  const [sessions, setSessions] = useState(12);
  const [seats, setSeats] = useState(8);
  const [fee, setFee] = useState(8000);
  const [start, setStart] = useState("2026-05-15");

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleTeacherPick = (id) => {
    setSelectedTeacherId(id);
    const t = teachers.find((item) => item.id === id);
    if (t) {
      setTeacherName(t.name);
      setInstrument(t.instrument);
      setExperience(t.experience || "");
      setBio(t.bio || "");
    }
    setError("");
  };

  const handleModeSwitch = (nextMode) => {
    setTeacherMode(nextMode);
    setError("");
    if (nextMode === "new") {
      setTeacherName("");
      setInstrument(instruments[0]);
      setExperience("");
      setBio("");
    } else if (selectedTeacherId) {
      handleTeacherPick(selectedTeacherId);
    }
  };

  const toggleDay = (day) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const days = dayOptions.filter((d) => selectedDays.includes(d)).join(" · ");
    if (!days) {
      setError("Pick at least one class day.");
      return;
    }

    setSaving(true);
    const res = await createBatch({
      teacherMode: isAdmin ? teacherMode : "existing",
      teacherId: isAdmin ? selectedTeacherId : user?.teacherId,
      teacherName,
      instrument,
      experience,
      bio,
      title,
      level,
      days,
      time,
      mode,
      sessions: Number(sessions),
      seats: Number(seats),
      fee: Number(fee),
      start,
    });
    setSaving(false);

    if (res?.error) {
      setError(res.error);
      return;
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        <h3 style={{ marginTop: 0 }}>Create new batch</h3>
        <p className="muted small">
          {isAdmin
            ? "Choose an existing teacher or add a new teacher, then set the batch timetable."
            : "Create a new batch under your teaching profile."}
        </p>

        <form onSubmit={submit} className="form" noValidate>
          {isAdmin && (
            <div className="chips" style={{ marginBottom: 4 }}>
              <button
                type="button"
                className={`chip ${teacherMode === "existing" ? "on" : ""}`}
                onClick={() => handleModeSwitch("existing")}
              >
                Existing teacher
              </button>
              <button
                type="button"
                className={`chip ${teacherMode === "new" ? "on" : ""}`}
                onClick={() => handleModeSwitch("new")}
              >
                Add new teacher
              </button>
            </div>
          )}

          {isAdmin && teacherMode === "existing" && (
            <label>
              Select teacher
              <select
                value={selectedTeacherId}
                onChange={(e) => handleTeacherPick(e.target.value)}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.instrument})
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="form-cols-2">
            <label>
              Teacher name
              <input
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                readOnly={!isAdmin || teacherMode === "existing"}
                placeholder="e.g. Kabir Sharma"
              />
            </label>
            <label>
              Instrument
              <select
                value={instrument}
                onChange={(e) => setInstrument(e.target.value)}
              >
                {instruments.map((ins) => (
                  <option key={ins} value={ins}>{ins}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-cols-2">
            <label>
              Experience
              <input
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="e.g. 6 years"
              />
            </label>
            <label>
              Batch title
              <input
                value={title}
                onChange={(e) => { setTitle(e.target.value); setError(""); }}
                placeholder="e.g. Evening Chord Lab"
              />
            </label>
          </div>

          <label>
            Teacher bio
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Short teaching background"
            />
          </label>

          <div>
            <div className="small muted" style={{ marginBottom: 6 }}>Class days</div>
            <div className="chips" style={{ marginBottom: 0 }}>
              {dayOptions.map((d) => (
                <button
                  type="button"
                  key={d}
                  className={`chip ${selectedDays.includes(d) ? "on" : ""}`}
                  onClick={() => toggleDay(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="form-cols-2">
            <label>
              Time slot
              <input
                value={time}
                onChange={(e) => { setTime(e.target.value); setError(""); }}
                placeholder="5:00 – 6:00 PM"
              />
            </label>
            <label>
              Start date
              <input
                type="date"
                value={start}
                onChange={(e) => { setStart(e.target.value); setError(""); }}
              />
            </label>
          </div>

          <div className="form-cols-2">
            <label>
              Level
              <select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </label>
            <label>
              Mode
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="Online">Online</option>
                <option value="Studio">Studio</option>
              </select>
            </label>
          </div>

          <div className="form-cols-3">
            <label>
              Seats
              <input
                type="number"
                min="1"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
              />
            </label>
            <label>
              Sessions
              <input
                type="number"
                min="1"
                value={sessions}
                onChange={(e) => setSessions(e.target.value)}
              />
            </label>
            <label>
              Amount / fee (INR)
              <input
                type="number"
                min="0"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
              />
            </label>
          </div>

          {error && <div className="text-danger small">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Create batch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
