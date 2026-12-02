"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PlugZap } from "lucide-react";
import LogOutButton from "../components/Layout/Elements/LogOutButton";
import MfaSettings from "../components/User/MfaSettings";

import PageWrapper from "../components/Layout/PageWrapper";
import {
  authError,
  authInput,
  button,
  buttonPrimary,
  buttonStack,
  card,
  cardRow,
  iconButton,
  pageTitle,
  rowLabel,
  rowValue,
  rowValueConnect,
} from "../components/ui/styles";
import { createClient } from "@/lib/supabase/client";
import { setTeacherMode } from "@/lib/teacherMode";
import { fetchJoinedClassrooms, joinClassroom } from "@/lib/api/studentClassrooms";

function Profile() {
  const [user, setUser] = useState(null);
  const [classes, setClasses] = useState([]);
  const router = useRouter();

  const joinDialog = useRef(null);
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      const role = data.user.user_metadata?.account_type;
      setUser({
        name: data.user.user_metadata?.display_name ?? "Student",
        email: data.user.email,
        role,
        teacherShareCode: data.user.user_metadata?.teacher_share_code,
      });
      if (role !== "teacher") {
        fetchJoinedClassrooms().then(setClasses).catch(() => setClasses([]));
      }
    });
  }, []);

  function openJoin() {
    setCode("");
    setJoinError(null);
    joinDialog.current?.showModal();
  }

  async function handleJoin(event) {
    event.preventDefault();
    setJoining(true);
    setJoinError(null);
    try {
      await joinClassroom(code);
      setClasses(await fetchJoinedClassrooms());
      joinDialog.current?.close();
    } catch (err) {
      setJoinError(err.message ?? "Could not join the classroom.");
    } finally {
      setJoining(false);
    }
  }

  async function handleLogout() {
    await createClient().auth.signOut();
    setTeacherMode(false);
    router.push("/login");
    router.refresh();
  }

  if (!user) {
    return <PageWrapper basic><p className="text-center">Loading…</p></PageWrapper>;
  }

  const connectedLabel = classes.length
    ? classes.map((c) => `${c.class_name} (${c.teacher_name ?? "Teacher"})`).join(", ")
    : "Not connected";

  return (
    <PageWrapper basic>
        <h1 className={pageTitle}>Hello, {user.name}</h1>

        <div className={card}>
          <div className={cardRow}>
            <span className={rowLabel}>Name</span>
            <span className={rowValue}>{user.name}</span>
          </div>

          <div className={cardRow}>
            <span className={rowLabel}>Email</span>
            <span className={rowValue}>{user.email}</span>
          </div>

          {user.role === "teacher" && (
            <div className={cardRow}>
              <span className={rowLabel}>Teacher share code</span>
              <span className={rowValue}>{user.teacherShareCode ?? "Unavailable"}</span>
            </div>
          )}

          {user.role !== "teacher" && (
            <div className={cardRow}>
              <span className={rowLabel}>Connected teacher</span>
              <span className={rowValueConnect}>
                {connectedLabel}
                <button
                  type="button"
                  className={iconButton}
                  title="Join a classroom"
                  aria-label="Join a classroom"
                  onClick={openJoin}
                >
                  <PlugZap size={16} />
                </button>
              </span>
            </div>
          )}
        </div>

        <MfaSettings />

        <div className={buttonStack}>
          <LogOutButton handleLogout={handleLogout}/>
        </div>

        <dialog
          ref={joinDialog}
          aria-labelledby="join-title"
          className="fixed inset-0 m-auto w-11/12 max-w-md rounded-card border border-border bg-surface p-space-5 text-text shadow-xl backdrop:bg-black/40"
        >
          <form onSubmit={handleJoin}>
            <h2 id="join-title" className="mb-space-3 text-lg font-medium">
              Join a classroom
            </h2>
            <p className="mb-space-4 text-sm text-text-muted">
              Enter the code your teacher gave you.
            </p>
            <label className="mb-space-2 block text-sm" htmlFor="join-code">
              Classroom code
            </label>
            <input
              id="join-code"
              type="text"
              className={`${authInput} font-mono uppercase tracking-[0.3em]`}
              placeholder="ABC23"
              autoComplete="off"
              maxLength={5}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
            {joinError && <p className={authError} role="alert">{joinError}</p>}
            <div className="mt-space-4 flex gap-space-2">
              <button
                type="button"
                className={`${button} flex-1`}
                onClick={() => joinDialog.current?.close()}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`${buttonPrimary} flex-1`}
                disabled={joining || !code.trim()}
              >
                {joining ? "Joining…" : "Join"}
              </button>
            </div>
          </form>
        </dialog>
    </PageWrapper>
  );
}

export default Profile;