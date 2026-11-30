"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Plus } from "lucide-react";
import PageWrapper from "../components/Layout/PageWrapper";
import Sidebar from "../components/Layout/Sidebar";
import {
  authError,
  authInput,
  button,
  buttonPrimary,
  card,
  iconButton,
  pageTitle,
} from "../components/ui/styles";
import { createClassroom, fetchMyClassrooms } from "@/lib/api/classrooms";

function CopyCodeButton({ code }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can fail on http or in some browsers; the code is still visible.
    }
  }

  return (
    <button
      type="button"
      className={iconButton}
      onClick={copy}
      aria-label={copied ? "Copied" : `Copy code ${code}`}
      title={copied ? "Copied" : "Copy code"}
    >
      {copied ? <Check size={16} /> : <Copy size={16} />}
    </button>
  );
}

function TeacherDash() {
  const dialog = useRef(null);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);
  const [created, setCreated] = useState(null);

  const students = <p className="text-sm text-text-muted">No students yet.</p>;

  function openDialog() {
    setName("");
    setCreateError(null);
    setCreated(null);
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }

  useEffect(() => {
    fetchMyClassrooms()
      .then(setClassrooms)
      .catch((err) => setLoadError(err.message ?? "Could not load classrooms."))
      .finally(() => setLoading(false));

    const url = new URL(window.location.href);
    if (url.searchParams.get("welcome") !== "signup") return;

    url.searchParams.delete("welcome");
    window.history.replaceState(window.history.state, "", url);
    openDialog();
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const classroom = await createClassroom(name);
      setClassrooms((prev) => [classroom, ...prev]);
      setCreated(classroom);
    } catch (err) {
      setCreateError(err.message ?? "Could not create the classroom.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <PageWrapper>
      <Sidebar title="Students" side="left">
        {students}
      </Sidebar>

      <main className="flex-1 p-space-5">
        <h1 className={pageTitle}>Faculty Dashboard</h1>
      </main>

      <Sidebar title="Classrooms" side="right">
        <button type="button" className={button} onClick={openDialog}>
          <Plus size={16} /> New classroom
        </button>

        {loading && <p className="text-sm text-text-muted">Loading…</p>}
        {loadError && <p className={authError}>{loadError}</p>}
        {!loading && !loadError && classrooms.length === 0 && (
          <p className="text-sm text-text-muted">No classrooms yet.</p>
        )}

        {classrooms.map((c) => (
          <div key={c.id} className={`${card} p-space-3`}>
            <span className="text-sm font-medium">{c.name}</span>
            <span className="mt-1 flex items-center justify-between font-mono text-sm tracking-[0.15em] text-text-muted">
              {c.join_code}
              <CopyCodeButton code={c.join_code} />
            </span>
          </div>
        ))}
      </Sidebar>

      <dialog
        ref={dialog}
        aria-labelledby="classroom-dialog-title"
        className="fixed inset-0 m-auto w-11/12 max-w-md rounded-card border border-border bg-surface p-space-5 text-text shadow-xl backdrop:bg-black/40"
      >
        {created ? (
          <>
            <h2 id="classroom-dialog-title" className="mb-space-3 text-lg font-medium">
              {created.name} is ready
            </h2>
            <p className="mb-space-4 text-sm text-text-muted">
              Share this code with your students so they can join.
            </p>
            <div className="flex items-center justify-center gap-space-3 rounded-card border border-border py-space-4">
              <span className="font-mono text-3xl tracking-[0.3em]">{created.join_code}</span>
              <CopyCodeButton code={created.join_code} />
            </div>
            <button
              type="button"
              className={`${buttonPrimary} mt-space-4 w-full`}
              onClick={() => dialog.current?.close()}
            >
              Done
            </button>
          </>
        ) : (
          <form onSubmit={handleCreate}>
            <h2 id="classroom-dialog-title" className="mb-space-3 text-lg font-medium">
              Create a classroom
            </h2>
            <p className="mb-space-4 text-sm text-text-muted">
              Name your class and we will generate a join code for your students.
            </p>
            <label className="mb-space-2 block text-sm" htmlFor="classroom-name">
              Classroom name
            </label>
            <input
              id="classroom-name"
              type="text"
              className={authInput}
              placeholder="e.g. APUSH Period 3"
              autoComplete="off"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            {createError && <p className={authError} role="alert">{createError}</p>}
            <div className="mt-space-4 flex gap-space-2">
              <button
                type="button"
                className={`${button} flex-1`}
                onClick={() => dialog.current?.close()}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`${buttonPrimary} flex-1`}
                disabled={creating || !name.trim()}
              >
                {creating ? "Creating…" : "Create"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </PageWrapper>
  );
}

export default TeacherDash;