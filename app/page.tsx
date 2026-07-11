"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

type Role = "CHILD" | "CAREGIVER" | "LIBRARIAN";

type LibrarianData = {
  id: string;
  libraryName: string;
  username: string;
  email: string;
};

const roles: {
  role: Role;
  emoji: string;
  title: string;
  description: string;
  bg: string;
  hover: string;
  shadow: string;
}[] = [
  {
    role: "CHILD",
    emoji: "🧸",
    title: "I am a Kid!",
    description:
      "Ask questions, build things, and explore with Sparky your AI buddy!",
    bg: "bg-amber-400",
    hover: "hover:bg-amber-300",
    shadow: "shadow-amber-200",
  },
  // {
  //   role: "CAREGIVER",
  //   emoji: "🤗",
  //   title: "I am a Caregiver",
  //   description: "Join your child's learning session and see how they grow",
  //   bg: "bg-emerald-400",
  //   hover: "hover:bg-emerald-300",
  //   shadow: "shadow-emerald-200",
  // },
  {
    role: "LIBRARIAN",
    emoji: "📚",
    title: "I am a Librarian",
    description: "Manage sessions and guide children through maker activities",
    bg: "bg-violet-500",
    hover: "hover:bg-violet-400",
    shadow: "shadow-violet-200",
  },
];

// Shared slug logic — must match the server-side toUsername function
function toUsername(libraryName: string): string {
  return libraryName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

export default function Home() {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [codeModalRole, setCodeModalRole] = useState<
    "CHILD" | "CAREGIVER" | null
  >(null);

  function handleRoleSelect(role: Role) {
    if (role === "LIBRARIAN") {
      setShowModal(true);
      return;
    }
    setCodeModalRole(role as "CHILD" | "CAREGIVER");
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-sky-100 to-white px-6 py-12">
      <header className="flex flex-col items-center gap-3 mb-12">
        <Image src="/makermind.png" alt="MakeMind" width={280} height={280} />
      </header>

      <div className="flex flex-col sm:flex-row gap-6 w-full max-w-4xl">
        {roles.map(({ role, emoji, title, description, bg, hover, shadow }) => (
          <button
            key={role}
            onClick={() => handleRoleSelect(role)}
            className={`
              flex-1 flex flex-col items-center gap-4 rounded-3xl p-8
              ${bg} ${hover} shadow-xl ${shadow}
              cursor-pointer transition-transform duration-150 ease-out
              hover:scale-105 active:scale-95 text-white
            `}
          >
            <span
              className="text-7xl leading-none"
              role="img"
              aria-label={title}
            >
              {emoji}
            </span>
            <h2 className="text-2xl font-extrabold text-center leading-tight">
              {title}
            </h2>
            <p className="text-base font-medium text-center opacity-90 leading-relaxed">
              {description}
            </p>
          </button>
        ))}
      </div>

      {/* <div className="flex flex-col items-center gap-3 mt-10">
        <p className="text-base text-gray-400">
          Want to browse activities first?
        </p>
        <Link
          href="/activities"
          className="px-6 py-3 bg-white border-2 border-gray-300 text-gray-700 font-bold rounded-2xl hover:border-gray-400 hover:bg-gray-50 transition-colors text-base"
        >
          Browse Activities
        </Link>
      </div> */}

      {showModal && <LibrarianModal onClose={() => setShowModal(false)} />}
      {codeModalRole && (
        <CodeEntryModal
          role={codeModalRole}
          onClose={() => setCodeModalRole(null)}
        />
      )}
    </div>
  );
}

// ─── Code entry modal (Child / Caregiver) ─────────────────────────────────────

function CodeEntryModal({
  role,
  onClose,
}: {
  role: "CHILD" | "CAREGIVER";
  onClose: () => void;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== 4) {
      setError("Please enter a 4 digit code");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/sessions/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError("Invalid or expired code. Please check with your librarian.");
        return;
      }
      localStorage.setItem("mm_role", role);
      localStorage.setItem("mm_participant_id", data.participantCode);
      localStorage.setItem("mm_participant_db_id", data.id);
      localStorage.setItem("mm_session_code", code);
      localStorage.setItem("mm_librarian_session_id", data.librarianSessionId);
      if (data.activityTitle) {
        localStorage.setItem("mm_activity", data.activityTitle);
      }
      router.push("/session");
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const emoji = role === "CHILD" ? "🧸" : "🤗";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">
            Enter Session Code
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none font-light transition-colors"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleJoin} className="p-6 flex flex-col gap-5">
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="text-5xl">{emoji}</span>
            <p className="text-sm text-gray-500">
              Ask your librarian for the 4 digit session code
            </p>
          </div>

          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            value={code}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              setCode(v);
              if (error) setError("");
            }}
            placeholder="0000"
            className="w-full text-4xl font-extrabold text-center tracking-widest border-2 border-gray-200 rounded-2xl px-4 py-4 outline-none focus:border-violet-400 transition-colors"
          />

          {error && (
            <p className="text-sm text-red-600 font-medium text-center">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || code.length !== 4}
            className="w-full py-3 bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white font-bold rounded-xl text-base transition-colors"
          >
            {loading ? "Joining…" : "Join Session"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Librarian modal ──────────────────────────────────────────────────────────

function LibrarianModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [tab, setTab] = useState<"signin" | "register">("signin");
  const [registeredData, setRegisteredData] = useState<LibrarianData | null>(
    null,
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function saveAndGo(data: LibrarianData) {
    localStorage.setItem("mm_role", "LIBRARIAN");
    localStorage.setItem("mm_librarian", JSON.stringify(data));
    router.push("/session");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">📚 Library Login</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none font-light transition-colors"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {registeredData ? (
          <CredentialsScreen
            data={registeredData}
            onContinue={() => saveAndGo(registeredData)}
          />
        ) : (
          <>
            {/* Tabs */}
            <div className="flex border-b border-gray-100">
              {(["signin", "register"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex-1 py-3 text-base font-semibold transition-colors ${
                    tab === t
                      ? "text-violet-600 border-b-2 border-violet-500"
                      : "text-gray-400 hover:text-gray-600"
                  }`}
                >
                  {t === "signin" ? "Sign In" : "Register"}
                </button>
              ))}
            </div>

            <div className="p-6">
              {tab === "signin" ? (
                <SignInForm onSuccess={saveAndGo} />
              ) : (
                <RegisterForm onSuccess={setRegisteredData} />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Sign In form ─────────────────────────────────────────────────────────────

function SignInForm({
  onSuccess,
}: {
  onSuccess: (data: LibrarianData) => void;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sign in failed");
        return;
      }
      onSuccess(data as LibrarianData);
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Field
          label="Login Email / Username"
          type="text"
          value={username}
          onChange={setUsername}
          placeholder="library-name@makermind.lib"
          autoComplete="username"
        />
        <p className="text-xs text-gray-400 px-1">
          Use the email generated when you registered
        </p>
      </div>
      <Field
        label="Password"
        type="password"
        value={password}
        onChange={setPassword}
        placeholder="••••••••"
        autoComplete="current-password"
      />
      {error && <p className="text-sm text-red-600 font-medium">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white font-bold rounded-xl text-base transition-colors mt-1"
      >
        {loading ? "Signing in…" : "Sign In"}
      </button>
    </form>
  );
}

// ─── Register form ────────────────────────────────────────────────────────────

function RegisterForm({
  onSuccess,
}: {
  onSuccess: (data: LibrarianData) => void;
}) {
  const [libraryName, setLibraryName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const username = toUsername(libraryName);
  const email = username ? `${username}@makermind.lib` : "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ libraryName, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Registration failed");
        return;
      }
      onSuccess(data as LibrarianData);
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field
        label="Library Name"
        type="text"
        value={libraryName}
        onChange={setLibraryName}
        placeholder="e.g. Norman Public Library Central"
        autoComplete="organization"
      />

      {libraryName.trim() && (
        <div className="flex flex-col gap-1 -mt-2 px-1">
          <p className="text-sm text-gray-400">
            Your username will be:{" "}
            <span className="font-mono font-semibold text-violet-600">
              {username}
            </span>
          </p>
          <p className="text-sm text-gray-400">
            Your login email will be:{" "}
            <span className="font-mono font-semibold text-violet-600">
              {email}
            </span>
          </p>
        </div>
      )}

      <Field
        label="Password"
        type="password"
        value={password}
        onChange={setPassword}
        placeholder="At least 8 characters"
        autoComplete="new-password"
      />
      <Field
        label="Confirm Password"
        type="password"
        value={confirm}
        onChange={setConfirm}
        placeholder="Repeat password"
        autoComplete="new-password"
      />

      {error && <p className="text-sm text-red-600 font-medium">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white font-bold rounded-xl text-base transition-colors mt-1"
      >
        {loading ? "Creating account…" : "Create Account"}
      </button>
    </form>
  );
}

// ─── Post-registration credentials screen ────────────────────────────────────

function CredentialsScreen({
  data,
  onContinue,
}: {
  data: LibrarianData;
  onContinue: () => void;
}) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  function copyToClipboard(value: string, field: string) {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  return (
    <div className="p-6 flex flex-col gap-5">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="text-5xl">✅</span>
        <h3 className="text-xl font-extrabold text-gray-800">
          Account Created Successfully!
        </h3>
        <p className="text-sm text-gray-500 leading-relaxed">
          Please save your login credentials before continuing. You will need
          these to sign in again.
        </p>
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col gap-4">
        <CredentialRow label="Library Name" value={data.libraryName} />
        <CredentialRow
          label="Login Email"
          value={data.email}
          copied={copiedField === "email"}
          onCopy={() => copyToClipboard(data.email, "email")}
        />
        <CredentialRow
          label="Username"
          value={data.username}
          copied={copiedField === "username"}
          onCopy={() => copyToClipboard(data.username, "username")}
        />
      </div>

      <button
        type="button"
        onClick={() => {
          const content = [
            "MakerMind Library Credentials",
            "==============================",
            "",
            `Library Name: ${data.libraryName}`,
            `Login Email:  ${data.email}`,
            `Username:     ${data.username}`,
            "",
            "Use your login email and the password you chose to sign in.",
            "",
            "Sign in at: http://localhost:3000",
            "",
            `Generated on: ${new Date().toLocaleString()}`,
          ].join("\n");
          const blob = new Blob([content], { type: "text/plain" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `makermind-credentials-${data.username}.txt`;
          a.click();
          URL.revokeObjectURL(url);
        }}
        className="w-full py-2.5 border border-blue-500 text-blue-600 hover:bg-blue-50 font-semibold rounded-xl text-base transition-colors"
      >
        Download Credentials as Text File
      </button>

      <button
        onClick={onContinue}
        className="w-full py-3 bg-green-500 hover:bg-green-400 text-white font-bold rounded-xl text-base transition-colors"
      >
        I have saved my credentials
      </button>
    </div>
  );
}

function CredentialRow({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied?: boolean;
  onCopy?: () => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
        {label}
      </span>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-sm text-gray-800 break-all">
          {value}
        </span>
        {onCopy && (
          <button
            type="button"
            onClick={onCopy}
            className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors ${
              copied
                ? "bg-green-100 text-green-700"
                : "bg-gray-200 text-gray-600 hover:bg-gray-300"
            }`}
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Reusable form field ──────────────────────────────────────────────────────

function Field({
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
}) {
  const id = useRef(`field-${Math.random().toString(36).slice(2)}`);
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id.current}
        className="text-sm font-semibold text-gray-600"
      >
        {label}
      </label>
      <input
        id={id.current}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-base outline-none focus:border-violet-400 transition-colors"
      />
    </div>
  );
}
