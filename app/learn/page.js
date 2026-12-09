"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/StoreProvider";
import { formatDate } from "@/lib/data";

const typeLabel = {
  note: "Note",
  video: "Video link",
  pdf: "PDF link",
};

export default function LearnPage() {
  const router = useRouter();
  const {
    user,
    ready,
    batches,
    teachers,
    bookings,
    materials,
    addMaterial,
    deleteMaterial,
  } = useStore();

  const role = user?.role;
  const isStaff = role === "teacher" || role === "admin";

  useEffect(() => {
    if (ready && !user) {
      router.replace("/login");
    }
  }, [ready, user, router]);

  const manageableBatches = useMemo(() => {
    if (role === "admin") return batches;
    if (role === "teacher") return batches.filter((b) => b.teacherId === user?.teacherId);
    return [];
  }, [batches, role, user]);

  // Students only see materials for batches where they have an active booking.
  const studentBookedBatchIds = useMemo(() => {
    if (role !== "student") return new Set();
    return new Set(
      bookings
        .filter(
          (b) =>
            b.email?.toLowerCase() === user?.email?.toLowerCase() &&
            b.status !== "Cancelled" &&
            b.status !== "Refunded"
        )
        .map((b) => b.batchId)
    );
  }, [bookings, role, user]);

  const visibleBatches = useMemo(() => {
    if (isStaff) return manageableBatches;
    return batches.filter((b) => studentBookedBatchIds.has(b.id));
  }, [isStaff, manageableBatches, batches, studentBookedBatchIds]);

  const visibleBatchIds = useMemo(
    () => new Set(visibleBatches.map((b) => b.id)),
    [visibleBatches]
  );

  const visibleMaterials = useMemo(
    () => (materials || []).filter((m) => visibleBatchIds.has(m.batchId)),
    [materials, visibleBatchIds]
  );

  const [batchId, setBatchId] = useState("");
  const [title, setTitle] = useState("");
  const [type, setType] = useState("note");
  const [content, setContent] = useState("");
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedBatchId = visibleBatches.some((b) => b.id === batchId)
    ? batchId
    : visibleBatches[0]?.id || "";

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    if (!selectedBatchId) {
      setMsg("Please pick a batch.");
      return;
    }
    setSaving(true);
    const res = await addMaterial({
      batchId: selectedBatchId,
      title,
      type,
      content,
      url,
    });
    setSaving(false);
    if (res?.error) {
      setMsg(res.error);
      return;
    }
    setTitle("");
    setContent("");
    setUrl("");
    setMsg("Material added.");
  };

  if (!user) {
    return (
      <section className="container section-sm">
        <div className="empty panel">Loading learning materials...</div>
      </section>
    );
  }

  return (
    <>
      <section className="page-head">
        <div className="container row-between wrap">
          <div>
            <h1>Lecture material</h1>
            <p>
              {isStaff
                ? "Share class notes, video lessons, and PDF sheets with your batches."
                : "Class notes, practice videos, and PDF sheets for your active batches."}
            </p>
          </div>
          {role === "student" && (
            <Link href="/bookings" className="btn btn-outline btn-sm">
              My bookings
            </Link>
          )}
        </div>
      </section>

      <section className="container section-sm stack">
        {isStaff && (
          <div className="panel">
            <h2 className="h3" style={{ marginTop: 0 }}>Add notes or links</h2>
            {manageableBatches.length === 0 ? (
              <div className="empty">No batches assigned to your profile yet.</div>
            ) : (
              <form onSubmit={submit} className="form" noValidate>
                <div className="form-cols-3">
                  <label>
                    Batch
                    <select
                      value={selectedBatchId}
                      onChange={(e) => setBatchId(e.target.value)}
                    >
                      {manageableBatches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} ({b.days})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Material type
                    <select
                      value={type}
                      onChange={(e) => { setType(e.target.value); setMsg(""); }}
                    >
                      <option value="note">Text note</option>
                      <option value="video">Video link</option>
                      <option value="pdf">PDF link</option>
                    </select>
                  </label>
                  <label>
                    Title
                    <input
                      value={title}
                      onChange={(e) => { setTitle(e.target.value); setMsg(""); }}
                      placeholder="e.g. Week 1 chord chart"
                    />
                  </label>
                </div>

                {type === "note" ? (
                  <label>
                    Notes
                    <textarea
                      rows={3}
                      value={content}
                      onChange={(e) => { setContent(e.target.value); setMsg(""); }}
                      placeholder="Write practice instructions or theory notes..."
                    />
                  </label>
                ) : (
                  <label>
                    {type === "video" ? "Video URL" : "PDF URL"}
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => { setUrl(e.target.value); setMsg(""); }}
                      placeholder="https://..."
                    />
                  </label>
                )}

                <div className="row-between wrap">
                  <span className={msg === "Material added." ? "text-ok small" : "text-danger small"}>
                    {msg}
                  </span>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                    {saving ? "Saving..." : "Add material"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {visibleBatches.length === 0 ? (
          <div className="empty panel">
            {role === "student"
              ? "Book a batch first to unlock lecture notes, videos, and PDFs."
              : "No batches available yet."}
            {role === "student" && (
              <div style={{ marginTop: 12 }}>
                <Link href="/batches" className="btn btn-primary btn-sm">
                  Browse batches
                </Link>
              </div>
            )}
          </div>
        ) : (
          visibleBatches.map((batch) => {
            const teacher = teachers.find((t) => t.id === batch.teacherId);
            const items = visibleMaterials.filter((m) => m.batchId === batch.id);
            return (
              <div key={batch.id} className="panel">
                <div className="day-head">
                  <div>
                    <h2 className="h3 m0">{batch.title}</h2>
                    <div className="muted small">
                      with {teacher?.name || batch.teacherName} · {batch.days}, {batch.time}
                    </div>
                  </div>
                  <span className="muted small">
                    {items.length} item{items.length === 1 ? "" : "s"}
                  </span>
                </div>

                {items.length === 0 ? (
                  <div className="muted small" style={{ paddingTop: 10 }}>
                    No lecture material posted for this batch yet.
                  </div>
                ) : (
                  <div className="stack" style={{ marginTop: 12, gap: 10 }}>
                    {items.map((item) => (
                      <div key={item.id} className="material-card">
                        <div className="row-between wrap" style={{ gap: 8 }}>
                          <div className="row-gap">
                            <span className="pill pill-muted">
                              {typeLabel[item.type] || item.type}
                            </span>
                            <strong>{item.title}</strong>
                          </div>
                          <div className="row-gap">
                            <span className="muted small">
                              {item.addedBy} · {formatDate(item.createdOn)}
                            </span>
                            {isStaff && (
                              <button
                                type="button"
                                className="btn btn-outline btn-xs"
                                onClick={() => deleteMaterial(item.id)}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                        {item.type === "note" ? (
                          <p className="m0" style={{ marginTop: 8 }}>{item.content}</p>
                        ) : (
                          <div style={{ marginTop: 8 }}>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link small"
                            >
                              Open {item.type === "video" ? "video" : "PDF"}: {item.url}
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </>
  );
}
