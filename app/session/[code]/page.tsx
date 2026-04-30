"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type ParticipantSummary = {
  id: string;
  participantCode: string;
  role: string;
  createdAt: string;
  messageCount: number;
  lastMessageAt: string | null;
  starCount: number;
  needsHelp: boolean;
};

type BroadcastNoteItem = {
  id: string;
  note: string;
  sentAt: string;
};

type SessionDetail = {
  id: string;
  code: string;
  status: string;
  createdAt: string;
  closedAt: string | null;
  activity: { id: string; title: string; category: string } | null;
  participants: ParticipantSummary[];
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins === 1) return "1 min ago";
  if (mins < 60) return `${mins} mins ago`;
  const hours = Math.floor(mins / 60);
  if (hours === 1) return "1 hour ago";
  return `${hours} hours ago`;
}

export default function SessionMonitorPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const router = useRouter();
  const [code, setCode] = useState<string | null>(null);
  const [librarianId, setLibrarianId] = useState<string | null>(null);
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [broadcastNotes, setBroadcastNotes] = useState<BroadcastNoteItem[]>([]);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [sendError, setSendError] = useState("");
  const [closing, setClosing] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const sessionIdRef = useRef<string | null>(null);

  // Resolve params
  useEffect(() => {
    params.then((p) => setCode(p.code));
  }, [params]);

  // Read librarian from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("mm_librarian");
      if (!raw) {
        router.replace("/");
        return;
      }
      const lib = JSON.parse(raw) as { id?: string };
      if (!lib.id) {
        router.replace("/");
        return;
      }
      setLibrarianId(lib.id);
    } catch {
      router.replace("/");
    }
  }, [router]);

  // Poll session + broadcast notes every 10 s
  useEffect(() => {
    if (!code) return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/librarian/sessions/by-code/${code}`);
        if (res.status === 404) {
          setNotFound(true);
          return;
        }
        if (res.ok) {
          const data: SessionDetail = await res.json();
          setSession(data);
          sessionIdRef.current = data.id;
        }
      } catch {}

      if (sessionIdRef.current) {
        try {
          const res = await fetch(
            `/api/librarian/sessions/${sessionIdRef.current}/broadcast`,
          );
          const data = await res.json();
          if (Array.isArray(data)) setBroadcastNotes(data);
        } catch {}
      }
    };

    poll();
    const interval = setInterval(poll, 10000);
    return () => clearInterval(interval);
  }, [code]);

  async function handleSendNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim() || !librarianId || !sessionIdRef.current) return;
    setSendError("");
    setSending(true);
    try {
      const res = await fetch(
        `/api/librarian/sessions/${sessionIdRef.current}/broadcast`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note, librarianId }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setSendError(data.error ?? "Failed to send");
        return;
      }
      setNote("");
      setSendSuccess(true);
      setTimeout(() => setSendSuccess(false), 3000);
      // Refresh notes
      const notesRes = await fetch(
        `/api/librarian/sessions/${sessionIdRef.current}/broadcast`,
      );
      const notesData = await notesRes.json();
      if (Array.isArray(notesData)) setBroadcastNotes(notesData);
    } catch {
      setSendError("Could not connect. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function dismissHelp(participantId: string) {
    try {
      await fetch(`/api/participants/${participantId}/help`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ needsHelp: false }),
      });
      // Optimistically update local state
      setSession((prev) =>
        prev
          ? {
              ...prev,
              participants: prev.participants.map((p) =>
                p.id === participantId ? { ...p, needsHelp: false } : p,
              ),
            }
          : prev,
      );
    } catch {}
  }

  async function handleCloseSession() {
    if (!sessionIdRef.current) return;
    setClosing(true);
    try {
      await fetch(`/api/librarian/sessions/${sessionIdRef.current}/close`, {
        method: "POST",
      });
      router.push("/session");
    } catch {
      setClosing(false);
    }
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center flex flex-col gap-3">
          <p className="text-xl font-bold text-gray-700">Session not found</p>
          <button
            onClick={() => router.push("/session")}
            className="text-violet-600 font-semibold hover:underline"
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-400 text-base animate-pulse">
          Loading session…
        </p>
      </div>
    );
  }

  const totalMessages = session.participants.reduce(
    (sum, p) => sum + p.messageCount,
    0,
  );
  const childCount = session.participants.filter(
    (p) => p.role === "CHILD",
  ).length;
  const caregiverCount = session.participants.filter(
    (p) => p.role === "CAREGIVER",
  ).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center gap-3">
          <button
            onClick={() => router.push("/session")}
            // className="text-gray-500 hover:text-gray-800 font-semibold transition-colors text-sm shrink-0"
            className="shrink-0 px-4 py-2 bg-blue-100 text-blue-500 hover:bg-blue-200 disabled:opacity-50 font-semibold rounded-xl text-sm transition-colors"
          >
            Back to Dashboard
          </button>

          <div className="flex flex-wrap items-center justify-center gap-3 flex-1 min-w-0">
            <span className="text-2xl font-extrabold text-gray-800 tabular-nums">
              Session: {session.code}
            </span>

            {session.activity && (
              <span className="text-sm text-gray-500 font-medium truncate">
                📋 {session.activity.title}
              </span>
            )}

            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${
                session.status === "ACTIVE"
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              {session.status}
            </span>
          </div>

          {session.status === "ACTIVE" && (
            <button
              onClick={handleCloseSession}
              disabled={closing}
              className="shrink-0 px-4 py-2 bg-red-100 text-red-600 hover:bg-red-200 disabled:opacity-50 font-semibold rounded-xl text-sm transition-colors"
            >
              {closing ? "Closing…" : "Close Session"}
            </button>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column (2/3) */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Participants */}
          <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-4">
            <h2 className="text-lg font-bold text-gray-700">Participants</h2>

            {session.participants.length === 0 ? (
              <p className="text-base text-gray-400 italic leading-relaxed">
                No participants have joined yet. Share the session code with
                your participants.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-gray-100">
                {session.participants.map((p) => {
                  const isKid = p.participantCode.startsWith("KID");
                  return (
                    <li
                      key={p.id}
                      className={`flex items-center gap-3 py-3 first:pt-0 last:pb-0 rounded-xl transition-colors ${
                        p.needsHelp ? "bg-amber-50 px-3 -mx-3" : ""
                      }`}
                    >
                      <span className="text-2xl shrink-0">
                        {isKid ? "🧸" : "🤗"}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-gray-800 font-mono">
                            {p.participantCode}
                          </span>
                          <span className="text-xs text-gray-400">
                            {isKid ? "Child" : "Caregiver"}
                          </span>
                          {p.needsHelp && (
                            <span className="flex items-center gap-1 text-xs font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full animate-pulse">
                              🙋 Needs Help
                            </span>
                          )}
                          {p.messageCount > 0 ? (
                            <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                              {p.messageCount} message
                              {p.messageCount !== 1 ? "s" : ""}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">
                              No messages yet
                            </span>
                          )}
                          {isKid && (
                            <span className="ml-auto text-base leading-none tracking-tight">
                              {[1, 2, 3, 4, 5].map((n) =>
                                n <= p.starCount ? "⭐" : "☆",
                              ).join("")}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5">
                          {p.lastMessageAt && (
                            <p className="text-xs text-gray-400">
                              Last active: {timeAgo(p.lastMessageAt)}
                            </p>
                          )}
                          {p.needsHelp && (
                            <button
                              onClick={() => dismissHelp(p.id)}
                              className="text-xs font-semibold text-amber-600 hover:text-amber-800 underline transition-colors"
                            >
                              Mark as helped
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Broadcast Notes Sent */}
          <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-4">
            <h2 className="text-lg font-bold text-gray-700">
              Broadcast Notes Sent
            </h2>

            {broadcastNotes.length === 0 ? (
              <p className="text-base text-gray-400 italic">
                No notes sent yet.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-gray-100">
                {broadcastNotes.map((n) => (
                  <li
                    key={n.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col gap-0.5"
                  >
                    <p className="text-base text-gray-800 leading-relaxed">
                      {n.note}
                    </p>
                    <p className="text-xs text-gray-400">{timeAgo(n.sentAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right column (1/3) */}
        <div className="flex flex-col gap-6">
          {/* Send Note to All */}
          <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-700">
                📢 Broadcast to All Participants
              </h2>
            </div>

            <form onSubmit={handleSendNote} className="flex flex-col gap-3">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Type a helpful note or instruction for all participants..."
                rows={4}
                className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-base outline-none focus:border-violet-400 transition-colors resize-none"
              />

              {sendSuccess && (
                <p className="text-sm text-green-700 font-semibold">
                  ✅ Note sent!
                </p>
              )}
              {sendError && (
                <p className="text-sm text-red-600 font-medium">{sendError}</p>
              )}

              <button
                type="submit"
                disabled={sending || !note.trim()}
                className="w-full py-3 bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white font-bold rounded-xl text-base transition-colors"
              >
                {sending ? "Sending…" : "Send to All"}
              </button>
            </form>
          </div>

          {/* Session Stats */}
          <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-3">
            <h2 className="text-lg font-bold text-gray-700">Session Stats</h2>
            <dl className="flex flex-col gap-2.5">
              {[
                {
                  label: "Total Participants",
                  value: session.participants.length,
                },
                { label: "Children", value: childCount },
                { label: "Caregivers", value: caregiverCount },
                { label: "Total Messages", value: totalMessages },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0"
                >
                  <dt className="text-sm text-gray-500">{label}</dt>
                  <dd className="text-sm font-bold text-gray-800">{value}</dd>
                </div>
              ))}
              <div className="flex justify-between items-center py-1.5">
                <dt className="text-sm text-gray-500">Session Started</dt>
                <dd className="text-sm font-bold text-gray-800">
                  {new Date(session.createdAt).toLocaleString([], {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </main>
    </div>
  );
}
