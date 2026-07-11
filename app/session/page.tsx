"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import Image from "next/image";

type Role = "CHILD" | "CAREGIVER" | "LIBRARIAN";
type Message = {
  from: "user" | "sparky";
  text: string;
  type?: "text" | "image";
};

const INITIAL_MESSAGE: Message = {
  from: "sparky",
  text: "Hi! I am Sparky, your maker buddy! 🚀 What are we building today?",
};

const QUICK_PROMPTS = [
  { label: "🤖 Build a Robot", value: "Build a Robot" },
  { label: "🎮 Make a Game", value: "Make a Game" },
  { label: "🔬 Science Experiment", value: "Science Experiment" },
  { label: "🎨 Art Project", value: "Art Project" },
];

const CAREGIVER_TIPS = [
  "Ask your child open-ended questions like: What do you think will happen next?",
  "Let your child lead — your role is to encourage, not to answer for them",
  "Celebrate effort and curiosity, not just correct answers",
  "If Sparky suggests an activity, try doing it together with your child",
];

const ACTIVITY_TITLES = [
  "Paper Circuit Greeting Card",
  "Scratch Maze Game",
  "Baking Soda Volcano",
  "Cardboard Robot",
  "Color Mixing with Code",
  "Bridge Strength Test",
  "AI Story Collage",
  "LED Wearable Badge",
];

const FREE_EXPLORE_PROMPTS = [
  "What can we build today? 🛠️",
  "Teach me something cool! 🚀",
  "What is your favorite science fact? 🧠",
  "Can we do an art project? 🎨",
];

type Phase = "BRAINSTORM" | "DESIGN" | "MAKE" | "TEST";

const PHASES: {
  id: Phase;
  emoji: string;
  color: string;
  name: string;
  description: string;
}[] = [
  {
    id: "BRAINSTORM",
    emoji: "💡",
    color: "violet",
    name: "Brainstorm",
    description: "Generate ideas and imagine possibilities",
  },
  {
    id: "DESIGN",
    emoji: "✏️",
    color: "blue",
    name: "Design",
    description: "Plan your creation and visualize it",
  },
  {
    id: "MAKE",
    emoji: "🔨",
    color: "orange",
    name: "Make",
    description: "Build your project with Sparky's help",
  },
  {
    id: "TEST",
    emoji: "🧪",
    color: "green",
    name: "Test",
    description: "Test, evaluate and improve your work",
  },
];

const PHASE_STEPS: Record<Phase, string[]> = {
  BRAINSTORM: [
    "Tell Sparky what you want to create 💡",
    "Ask Sparky for wild ideas and inspiration 🌈",
    "Pick your favorite idea to build ⭐",
  ],
  DESIGN: [
    "Describe your design to Sparky ✏️",
    "Ask Sparky to draw your design 🎨",
    "Plan what materials you need 📋",
  ],
  MAKE: [
    "Start building your project 🔨",
    "Ask Sparky for help when stuck 🤔",
    "Take it one step at a time 👣",
  ],
  TEST: [
    "Test your creation and see what happens 🧪",
    "Tell Sparky what worked and what did not 📊",
    "Ask Sparky how to make it even better 🚀",
  ],
};

// ─── Root component ───────────────────────────────────────────────────────────

export default function SessionPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionStart] = useState(() => new Date());

  useEffect(() => {
    const stored = localStorage.getItem("mm_role") as Role | null;
    if (!stored) {
      router.replace("/");
      return;
    }
    setRole(stored);

    fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: stored }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.id) setSessionId(data.id);
      })
      .catch(() => {
        // Session creation failed — chat still works, messages just won't be persisted
      });
  }, [router]);

  if (!role) return null;
  if (role === "CHILD") return <ChildView sessionId={sessionId} />;
  if (role === "CAREGIVER") return <CaregiverView />;
  return <LibrarianView sessionStart={sessionStart} />;
}

// ─── Child view ───────────────────────────────────────────────────────────────

type ActivityInfo = {
  title: string;
  description: string;
  category: string;
  ageMin: number;
  ageMax: number;
};

function ChildView({ sessionId }: { sessionId: string | null }) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [participantDbId, setParticipantDbId] = useState<string | null>(null);
  const [librarianSessionId, setLibrarianSessionId] = useState<string | null>(
    null,
  );
  const [activityId, setActivityId] = useState<string | null>(null);
  const [activity, setActivity] = useState<ActivityInfo | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  const [helpSent, setHelpSent] = useState(false);
  const [currentPhase, setCurrentPhase] = useState<Phase>("BRAINSTORM");
  const [generatingImage, setGeneratingImage] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [latestBroadcast, setLatestBroadcast] = useState<{
    id: string;
    note: string;
    sentAt: string;
  } | null>(null);
  const [dismissedNoteId, setDismissedNoteId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const joinedAt = useRef(new Date().toISOString());
  const lastNoteIdRef = useRef<string | null>(null);

  const userMessageCount = messages.filter((m) => m.from === "user").length;

  useEffect(() => {
    if (userMessageCount >= 11) setCurrentPhase("TEST");
    else if (userMessageCount >= 6) setCurrentPhase("MAKE");
    else if (userMessageCount >= 3) setCurrentPhase("DESIGN");
    else setCurrentPhase("BRAINSTORM");
  }, [userMessageCount]);

  useEffect(() => {
    setShowSuggestions(false);
  }, [currentPhase]);

  useEffect(() => {
    setParticipantId(localStorage.getItem("mm_participant_id"));
    setParticipantDbId(localStorage.getItem("mm_participant_db_id"));
    setLibrarianSessionId(localStorage.getItem("mm_librarian_session_id"));
  }, []);

  useEffect(() => {
    if (!librarianSessionId) return;
    fetch(`/api/librarian/sessions/${librarianSessionId}`)
      .then((r) => r.json())
      .then((data: { activityId?: string; activity?: ActivityInfo }) => {
        if (data?.activityId) setActivityId(data.activityId);
        if (data?.activity) setActivity(data.activity);
      })
      .catch(() => {});
  }, [librarianSessionId]);

  useEffect(() => {
    const id = localStorage.getItem("mm_librarian_session_id");
    if (!id) return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/librarian/sessions/${id}/broadcast`);
        if (!res.ok) return;
        const data = await res.json();
        if (!Array.isArray(data) || data.length === 0) return;

        const fresh = data.filter(
          (n: { id: string; note: string; sentAt: string }) =>
            new Date(n.sentAt) > new Date(joinedAt.current),
        );
        if (fresh.length === 0) return;

        const newest = fresh[0];
        if (newest.id !== lastNoteIdRef.current) {
          lastNoteIdRef.current = newest.id;
          setLatestBroadcast(newest);
          setDismissedNoteId(null);
        }
      } catch {}
    };

    poll();
    const timer = setInterval(poll, 8000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  useEffect(() => {
    const activityName = localStorage.getItem("mm_activity");
    if (!activityName) return;
    localStorage.removeItem("mm_activity");
    setMessages([
      {
        from: "sparky",
        text: `Hi! I am Sparky 🤖 Today we are working on ${activityName}! What would you like to know first? You can click one of the suggestions on the left to get started, or ask me anything! ✨`,
      },
    ]);
  }, []);

  async function fetchSuggestions(currentMessages: Message[]) {
    if (currentMessages.filter((m) => m.from === "user").length === 0) return;
    setIsFetchingSuggestions(true);
    try {
      const res = await fetch("/api/chat/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          history: currentMessages.map((m) => ({
            role: m.from === "user" ? "user" : "assistant",
            content: m.text,
          })),
          activityId: activityId ?? undefined,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
        setSuggestions(data.suggestions);
      }
    } catch {
      // Non-blocking — silently swallow failures
    } finally {
      setIsFetchingSuggestions(false);
    }
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    setInput("");
    setMessages((prev) => [...prev, { from: "user", text: trimmed }]);

    const IMAGE_TRIGGERS = [
      "draw it",
      "draw that",
      "show me what it looks like",
      "generate image",
      "create a picture",
      "visualize it",
    ];
    const lower = trimmed.toLowerCase();
    const isImageRequest = IMAGE_TRIGGERS.some((t) => lower.includes(t));

    if (isImageRequest) {
      setIsTyping(true);
      setGeneratingImage(true);
      setMessages((prev) => [
        ...prev,
        {
          from: "sparky",
          text: "Let me draw that for you! 🎨 Give me a moment...",
        },
      ]);
      try {
        const userMessages = messages
          .filter((m) => m.from === "user")
          .slice(-5)
          .map((m) => m.text)
          .join(". ");

        const imagePrompt = activity?.title
          ? `${userMessages} for a ${activity.title} activity`
          : userMessages;

        const res = await fetch("/api/generate-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: imagePrompt,
            activityTitle: activity?.title ?? "maker activity",
          }),
        });
        const data = await res.json();
        if (data.imageUrl) {
          setMessages((prev) => [
            ...prev,
            { from: "sparky", text: data.imageUrl, type: "image" as const },
          ]);
          setMessages((prev) => [
            ...prev,
            {
              from: "sparky",
              text: `Here is what your ${activity?.title ?? "project"} could look like! 🎨 Does this match what you imagined? You can use this as inspiration for your design!`,
            },
          ]);
        } else {
          setMessages((prev) => [
            ...prev,
            {
              from: "sparky",
              text: "Hmm, I had trouble drawing that. Let me know what you want to make and I can describe it instead! 🤔",
            },
          ]);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            from: "sparky",
            text: "Oops! I couldn't generate an image right now. Try again in a moment! 🔧",
          },
        ]);
      } finally {
        setIsTyping(false);
        setGeneratingImage(false);
      }
      return;
    }

    setIsTyping(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          role: "CHILD",
          sessionId: sessionId ?? undefined,
          participantId: participantDbId ?? undefined,
          librarianSessionId: librarianSessionId ?? undefined,
          activityId: activityId ?? undefined,
          currentPhase,
          history: [],
        }),
      });
      const data = await res.json();
      const reply = data.reply ?? "Hmm, let me think about that! 🤔";
      setMessages((prev) => [...prev, { from: "sparky", text: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          from: "sparky",
          text: "Oops! I couldn't connect right now. Try again in a moment! 🔧",
        },
      ]);
    } finally {
      setIsTyping(false);
    }

    setMessages((current) => {
      fetchSuggestions(current);
      return current;
    });
  }

  return (
    <div className="flex flex-col lg:flex-row lg:h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-3 gap-3">
      {/* ── LEFT PANEL ── */}
      <div className="w-full lg:w-1/3 lg:shrink-0 bg-white rounded-2xl shadow-md flex flex-col overflow-y-auto">
        {/* Sparky header */}
        {/* <div className="flex flex-col items-center pt-6 pb-4 px-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-400 to-purple-600 flex items-center justify-center text-3xl shadow-sm">
            🤖
          </div>
          <h2 className="font-bold text-xl text-gray-800 mt-2">Sparky</h2>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-sm text-gray-500">Online</span>
          </div>
          <p className="text-sm text-gray-400 mt-1">Your AI Maker Buddy</p>
        </div> */}

        {/* Activity section */}
        <div className="border-t border-gray-100 mx-4" />
        {activity ? (
          <div className="px-4 py-4 flex flex-col gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
              Today&apos;s Activity
            </span>
            <h3 className="font-bold text-base text-gray-800">
              {activity.title}
            </h3>
            <span
              className={`self-start text-xs font-bold px-2.5 py-1 rounded-full ${CATEGORY_BADGE[activity.category] ?? "bg-gray-200 text-gray-700"}`}
            >
              {CATEGORY_EMOJI[activity.category] ?? "📌"}{" "}
              {activity.category.charAt(0) +
                activity.category.slice(1).toLowerCase()}
            </span>
            <span className="text-xs text-gray-400">
              Ages {activity.ageMin}–{activity.ageMax}
            </span>
            <p className="text-sm text-gray-600 leading-relaxed">
              {activity.description}
            </p>
          </div>
        ) : (
          <div className="px-4 py-4 flex flex-col gap-1">
            <p className="font-bold text-gray-800">🚀 Free Explore Mode</p>
            <p className="text-sm text-gray-400">
              Ask Sparky anything you&apos;re curious about!
            </p>
          </div>
        )}

        {/* Phase tracker */}
        <div className="border-t border-gray-100 mx-4" />
        <div className="px-4 py-4 flex flex-col gap-3">
          <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
            Your Journey
          </span>
          <div className="flex flex-col">
            {PHASES.map((phase, index) => {
              const phaseIndex = PHASES.findIndex((p) => p.id === currentPhase);
              const isCompleted = index < phaseIndex;
              const isCurrent = index === phaseIndex;
              const isFuture = index > phaseIndex;
              const colorClasses: Record<
                string,
                { bg: string; ring: string; text: string }
              > = {
                violet: {
                  bg: "bg-violet-500",
                  ring: "ring-violet-400",
                  text: "text-violet-600",
                },
                blue: {
                  bg: "bg-blue-500",
                  ring: "ring-blue-400",
                  text: "text-blue-600",
                },
                orange: {
                  bg: "bg-orange-500",
                  ring: "ring-orange-400",
                  text: "text-orange-600",
                },
                green: {
                  bg: "bg-green-500",
                  ring: "ring-green-400",
                  text: "text-green-600",
                },
              };
              const c = colorClasses[phase.color];
              return (
                <div key={phase.id} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-lg border-2 transition-all ${
                        isCompleted
                          ? "bg-green-100 border-green-400"
                          : isCurrent
                            ? `${c.bg} border-transparent ring-2 ring-offset-2 ${c.ring} animate-pulse`
                            : "bg-gray-100 border-gray-200"
                      }`}
                    >
                      {isCompleted ? (
                        "✅"
                      ) : (
                        <span className={isFuture ? "opacity-40" : ""}>
                          {phase.emoji}
                        </span>
                      )}
                    </div>
                    {index < PHASES.length - 1 && (
                      <div
                        className={`w-0.5 h-5 ${isCompleted ? "bg-green-300" : "bg-gray-200"}`}
                      />
                    )}
                  </div>
                  <div className="flex flex-col gap-0.5 pb-4">
                    <span
                      className={`text-sm font-bold ${
                        isFuture
                          ? "text-gray-400"
                          : isCompleted
                            ? "text-green-700"
                            : c.text
                      }`}
                    >
                      {phase.name}
                    </span>
                    <span className="text-xs text-gray-400 leading-snug">
                      {phase.description}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Suggested prompts */}
        <div className="border-t border-gray-100 mx-4" />
        <div className="px-4 py-3 flex flex-col gap-2">
          <button
            onClick={() => setShowSuggestions((s) => !s)}
            className="w-full border border-violet-200 text-violet-600 bg-violet-50 hover:bg-violet-100 rounded-xl py-2 px-3 text-sm font-medium cursor-pointer flex items-center justify-between transition-colors"
          >
            <span>
              {showSuggestions
                ? "💭 Hide ideas"
                : "💭 Feeling stuck? Get ideas"}
            </span>
            <span className="text-xs">{showSuggestions ? "▲" : "▼"}</span>
          </button>
          {showSuggestions && (
            <div className="flex flex-col gap-1.5">
              {isFetchingSuggestions
                ? [1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-9 rounded-lg bg-gray-100 animate-pulse"
                    />
                  ))
                : (suggestions.length > 0
                    ? suggestions
                    : activity
                      ? (
                          {
                            BRAINSTORM: [
                              `Give me wild ideas for ${activity.title}! 💡`,
                              "What can I make with paper and tape? 🌈",
                              "What would be the coolest version? ⭐",
                              "Help me pick the best idea! 🎯",
                            ],
                            DESIGN: [
                              `Draw what my ${activity.title} could look like! 🎨`,
                              "What materials do I need? 📋",
                              "Help me plan my design ✏️",
                              "How should I build this? 🏗️",
                            ],
                            MAKE: [
                              "I am stuck, can you help? 🤔",
                              "What should I do next? 👣",
                              "How do I make it stronger? 💪",
                              "Give me a building tip! 🔨",
                            ],
                            TEST: [
                              "It is not working, help me fix it! 🔧",
                              "How can I make it better? 🚀",
                              "What did I do well? ⭐",
                              "What should I try differently? 🔄",
                            ],
                          } as Record<Phase, string[]>
                        )[currentPhase]
                      : FREE_EXPLORE_PROMPTS
                  ).map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => {
                        setShowSuggestions(false);
                        void sendMessage(prompt);
                      }}
                      className="w-full bg-white border border-violet-100 text-violet-700 hover:bg-violet-50 rounded-lg px-3 py-2 text-sm cursor-pointer text-left transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
            </div>
          )}
        </div>

        {/* Participant ID + Help + Exit */}
        <div className="mt-auto px-4 pb-4 pt-3 border-t border-gray-100 flex flex-col gap-3">
          <div className="group relative inline-block">
            <span className="text-xs text-gray-300 cursor-default">
              Your ID: {participantId ?? "KID-4821"}
            </span>
            <span className="pointer-events-none absolute bottom-full mb-1.5 left-0 whitespace-nowrap rounded bg-gray-700 px-2 py-1 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity z-10">
              This ID helps Librarian understand how kids learn
            </span>
          </div>
          <button
            disabled={helpSent || !participantDbId}
            onClick={async () => {
              if (!participantDbId) return;
              try {
                await fetch(`/api/participants/${participantDbId}/help`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ needsHelp: true }),
                });
              } catch {
                // silently ignore — button feedback is shown regardless
              }
              setHelpSent(true);
              setTimeout(() => setHelpSent(false), 60000);
            }}
            className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-colors ${
              helpSent
                ? "bg-amber-50 border border-amber-200 text-amber-600 cursor-not-allowed"
                : "bg-blue-50 border border-blue-200 text-blue-600 hover:bg-blue-100"
            }`}
          >
            {helpSent ? "✅ Help is on the way!" : "🙋 I Need Help!"}
          </button>
          <button
            onClick={() => {
              localStorage.removeItem("mm_participant_id");
              localStorage.removeItem("mm_participant_db_id");
              localStorage.removeItem("mm_librarian_session_id");
              localStorage.removeItem("mm_activity");
              router.push("/");
            }}
            className="w-full py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-500 font-semibold text-sm hover:bg-red-100 transition-colors"
          >
            🚪 Exit Session
          </button>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 flex flex-col bg-white rounded-2xl shadow-md overflow-hidden min-h-[500px] lg:min-h-0">
        {/* Header bar */}
        {/* <div className="bg-white rounded-t-2xl border-b border-gray-100 px-4 py-3 flex items-center justify-between shrink-0">
          <span className="font-bold text-gray-800 truncate">
            {activity ? activity.title : "Chat with Sparky"}
          </span>
          <span className="shrink-0 ml-2 bg-violet-100 text-violet-700 font-semibold text-sm px-3 py-1 rounded-full">
            💬 {messageCount} message{messageCount !== 1 ? "s" : ""}
          </span>
        </div> */}

        {/* Broadcast banner */}
        {latestBroadcast && latestBroadcast.id !== dismissedNoteId && (
          <div className="shrink-0 mx-4 mt-2 bg-gradient-to-r from-amber-50 to-amber-100 rounded-xl px-4 py-3 flex items-start gap-3">
            <span className="text-xl shrink-0">📢</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-0.5">
                Your librarian says:
              </p>
              <p className="text-sm text-amber-900 leading-relaxed">
                {latestBroadcast.note}
              </p>
            </div>
            <button
              onClick={() => setDismissedNoteId(latestBroadcast.id)}
              className="text-amber-400 hover:text-amber-600 text-xl leading-none shrink-0 mt-0.5 transition-colors"
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        )}

        {/* Chat messages */}
        <div className="flex-1 overflow-y-auto min-h-0 px-4 py-4 space-y-4 bg-gradient-to-b from-white to-violet-50">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex items-end gap-2 ${msg.from === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.from === "sparky" && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-purple-600 flex items-center justify-center text-white text-sm shrink-0 mb-0.5">
                  🤖
                </div>
              )}
              <div
                className={`flex flex-col gap-0.5 max-w-[75%] ${msg.from === "user" ? "items-end" : "items-start"}`}
              >
                <span
                  className={`text-xs ${msg.from === "user" ? "text-gray-400" : "text-violet-500"}`}
                >
                  {msg.from === "user" ? "You" : "Sparky"}
                </span>
                {msg.type === "image" ? (
                  <div className="bg-white shadow-sm rounded-2xl rounded-bl-sm border border-violet-100 p-3 flex flex-col gap-2">
                    <img
                      src={msg.text}
                      alt="Generated design"
                      className="rounded-xl max-w-full shadow-md mt-2 mb-2"
                    />
                    <button
                      onClick={async () => {
                        try {
                          const response = await fetch(msg.text);
                          const blob = await response.blob();
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = "sparky-design.png";
                          a.click();
                          URL.revokeObjectURL(url);
                        } catch {
                          window.open(msg.text, "_blank");
                        }
                      }}
                      className="text-center text-sm text-violet-600 hover:text-violet-800 font-semibold bg-violet-50 hover:bg-violet-100 rounded-xl px-3 py-2 transition-colors"
                    >
                      ⬇️ Save this image
                    </button>
                  </div>
                ) : (
                  <div
                    className={`px-4 py-3 text-base leading-relaxed ${
                      msg.from === "user"
                        ? "bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-2xl rounded-br-sm"
                        : "bg-white shadow-sm rounded-2xl rounded-bl-sm border border-violet-100 text-gray-800"
                    }`}
                  >
                    {msg.from === "user" ? (
                      msg.text
                    ) : (
                      <ReactMarkdown
                        components={{
                          p: ({ children }) => (
                            <p className="mb-1.5 last:mb-0">{children}</p>
                          ),
                          strong: ({ children }) => (
                            <strong className="font-semibold text-violet-700">
                              {children}
                            </strong>
                          ),
                          ul: ({ children }) => (
                            <ul className="list-disc pl-4 mb-1.5 space-y-0.5">
                              {children}
                            </ul>
                          ),
                          ol: ({ children }) => (
                            <ol className="list-decimal pl-4 mb-1.5 space-y-0.5">
                              {children}
                            </ol>
                          ),
                          li: ({ children }) => (
                            <li className="leading-snug">{children}</li>
                          ),
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex items-end gap-2 justify-start">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-purple-600 flex items-center justify-center text-white text-sm shrink-0 mb-0.5">
                🤖
              </div>
              <div className="bg-white rounded-2xl rounded-bl-sm px-4 py-3.5 flex gap-1.5 items-center shadow-sm border border-violet-100">
                <span
                  className="w-2.5 h-2.5 bg-violet-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="w-2.5 h-2.5 bg-violet-400 rounded-full animate-bounce"
                  style={{ animationDelay: "160ms" }}
                />
                <span
                  className="w-2.5 h-2.5 bg-violet-400 rounded-full animate-bounce"
                  style={{ animationDelay: "320ms" }}
                />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Quick activity chips */}
        {/* <div className="shrink-0 px-4 pt-2 overflow-x-auto border-t border-gray-100 bg-white">
          <div className="flex gap-2 w-max py-1 pb-2">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p.value}
                onClick={() => {
                  setInput(p.value);
                  inputRef.current?.focus();
                }}
                className="bg-violet-50 border border-violet-200 text-violet-700 rounded-full px-3 py-2 text-sm hover:bg-violet-100 cursor-pointer whitespace-nowrap transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div> */}

        {/* Input area */}
        <div className="shrink-0 px-3 pb-3 pt-2 bg-white rounded-b-2xl flex gap-2 items-center">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage(input)}
            placeholder="Ask Sparky anything..."
            className="flex-1 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-base outline-none focus:border-violet-400 focus:bg-white transition-colors"
          />

          {/* Mic button */}
          <div className="relative group shrink-0">
            <button
              disabled
              aria-label="Microphone — coming soon"
              className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center text-xl cursor-not-allowed select-none"
            >
              🎤
            </button>
            <span className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-gray-700 px-2 py-1 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity">
              Coming soon!
            </span>
          </div>

          <button
            onClick={() => sendMessage(input)}
            disabled={isTyping || generatingImage || !input.trim()}
            className="shrink-0 px-5 py-3 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          >
            Send ✨
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Caregiver view ───────────────────────────────────────────────────────────

function CaregiverView() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4 flex items-center gap-4 shadow-sm">
        <button
          onClick={() => router.push("/")}
          className="text-gray-400 hover:text-gray-700 font-semibold transition-colors"
        >
          Home
        </button>
        <h1 className="text-2xl font-bold text-gray-800">🤗 Caregiver View</h1>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 flex flex-col lg:flex-row gap-6">
        {/* Left: read-only chat pane */}
        <section className="flex-1 bg-white rounded-2xl shadow p-6 flex flex-col gap-4 min-h-[420px]">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-700">
              Child's Conversation
            </h2>
            <span className="text-xs font-bold bg-gray-100 text-gray-500 px-3 py-1 rounded-full uppercase tracking-wider">
              Read only
            </span>
          </div>
          <div className="flex-1 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center p-8">
            <p className="text-gray-400 text-base text-center leading-relaxed">
              Your child's conversation will appear here in real time
            </p>
          </div>
        </section>

        {/* Right: tips panel */}
        {/* <aside className="lg:w-80 flex flex-col gap-4">
          <h2 className="text-lg font-bold text-gray-700">Tips for You</h2>
          {CAREGIVER_TIPS.map((tip, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl shadow p-4 flex gap-3 items-start"
            >
              <span className="text-2xl shrink-0 mt-0.5">💡</span>
              <p className="text-base text-gray-600 leading-relaxed">{tip}</p>
            </div>
          ))}
        </aside> */}
      </main>
    </div>
  );
}

// ─── Librarian view ───────────────────────────────────────────────────────────

type Activity = {
  id: string;
  title: string;
  category: string;
  librarianId: string | null;
};
type FullActivity = {
  id: string;
  title: string;
  description: string;
  category: string;
  ageMin: number;
  ageMax: number;
  aiInstructions: string | null;
  tone: string | null;
  librarianId: string | null;
  createdAt: string;
};
type LibrarianSessionSummary = {
  id: string;
  code: string;
  status: string;
  createdAt: string;
  closedAt: string | null;
  activity: { id: string; title: string; category: string } | null;
  participantCount: number;
};

function LibrarianView({ sessionStart }: { sessionStart: Date }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [libraryName, setLibraryName] = useState("Librarian");
  const [username, setUsername] = useState("");
  const [librarianId, setLibrarianId] = useState<string | null>(null);

  // Session creation state
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selectedActivityId, setSelectedActivityId] = useState("");
  const [activeSession, setActiveSession] = useState<{
    id: string;
    code: string;
    activityId?: string;
    activityTitle?: string;
  } | null>(null);
  const [sessionCreating, setSessionCreating] = useState(false);
  const [sessionClosing, setSessionClosing] = useState(false);
  const [sessions, setSessions] = useState<LibrarianSessionSummary[]>([]);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(
    null,
  );
  const [exportingSessionId, setExportingSessionId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem("mm_librarian");
      if (raw) {
        const lib = JSON.parse(raw) as {
          id?: string;
          libraryName?: string;
          username?: string;
        };
        if (lib.libraryName) setLibraryName(lib.libraryName);
        if (lib.username) setUsername(lib.username);
        if (lib.id) setLibrarianId(lib.id);
      }
    } catch {
      // fall back to defaults
    }

    // Restore active session and verify it is still ACTIVE
    const rawSession = localStorage.getItem("mm_active_session");
    if (rawSession) {
      try {
        const saved = JSON.parse(rawSession) as {
          id: string;
          code: string;
          activityId?: string;
          activityTitle?: string;
        };
        fetch(`/api/librarian/sessions/by-code/${saved.code}`)
          .then((r) => r.json())
          .then((data: { status?: string }) => {
            if (data?.status === "ACTIVE") {
              setActiveSession({
                id: saved.id,
                code: saved.code,
                activityId: saved.activityId,
                activityTitle: saved.activityTitle,
              });
            } else {
              localStorage.removeItem("mm_active_session");
            }
          })
          .catch(() => localStorage.removeItem("mm_active_session"));
      } catch {
        localStorage.removeItem("mm_active_session");
      }
    }
  }, []);

  useEffect(() => {
    if (!librarianId) return;
    fetch(`/api/activities?librarianId=${librarianId}`)
      .then((r) => r.json())
      .then((data: unknown) => {
        if (Array.isArray(data)) setActivities(data);
      })
      .catch(() => {});
  }, [librarianId]);

  useEffect(() => {
    if (!librarianId) return;
    fetch(`/api/librarian/sessions?librarianId=${librarianId}`)
      .then((r) => r.json())
      .then((data: unknown) => {
        if (Array.isArray(data)) setSessions(data);
      })
      .catch(() => {});
  }, [librarianId]);

  async function handleCreateSession() {
    if (!librarianId) return;
    setSessionCreating(true);
    try {
      const res = await fetch("/api/librarian/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          librarianId,
          activityId: selectedActivityId || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const selectedActivity = activities.find(
          (a) => a.id === selectedActivityId,
        );
        const newSession = {
          id: data.id,
          code: data.code,
          activityId: selectedActivityId || undefined,
          activityTitle: selectedActivity?.title,
        };
        setActiveSession(newSession);
        localStorage.setItem("mm_active_session", JSON.stringify(newSession));
        setSessions((prev) => [
          {
            id: data.id,
            code: data.code,
            status: data.status,
            createdAt: data.createdAt,
            closedAt: null,
            activity:
              activities.find((a) => a.id === selectedActivityId) ?? null,
            participantCount: 0,
          },
          ...prev,
        ]);
      }
    } catch {
      // silently fail
    } finally {
      setSessionCreating(false);
    }
  }

  async function handleCloseSession() {
    if (!activeSession) return;
    setSessionClosing(true);
    try {
      await fetch(`/api/librarian/sessions/${activeSession.id}/close`, {
        method: "POST",
      });
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, status: "CLOSED", closedAt: new Date().toISOString() }
            : s,
        ),
      );
      setActiveSession(null);
      localStorage.removeItem("mm_active_session");
    } catch {
      // silently fail
    } finally {
      setSessionClosing(false);
    }
  }

  async function handleDeleteSession(sessionId: string, code: string) {
    if (!librarianId) return;
    if (
      !window.confirm(
        `Are you sure you want to delete session ${code}? This cannot be undone.`,
      )
    )
      return;
    setDeletingSessionId(sessionId);
    try {
      const res = await fetch(`/api/librarian/sessions/${sessionId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ librarianId }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to delete session");
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch {
      alert("Could not connect. Please try again.");
    } finally {
      setDeletingSessionId(null);
    }
  }

  async function handleExportSession(e: React.MouseEvent, code: string) {
    e.stopPropagation();
    setExportingSessionId(code);
    try {
      const res = await fetch(`/api/export/session/${code}`);
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `session-${code}-data.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Export failed. Please try again.");
    } finally {
      setExportingSessionId(null);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-12 py-4 flex items-center justify-between gap-2">
        {/* Left: avatar + name */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="pr-10 pl-16">
            <Image src="/makermind.png" alt="MakeMind" width={80} height={80} />
          </div>

          <div className="flex flex-col min-w-0">
            <span className="text-sm text-gray-500 leading-tight">
              Welcome back
            </span>
            <span className="text-lg font-bold text-gray-800 leading-tight truncate">
              {libraryName}
            </span>
          </div>
        </div>

        {/* Right: log out */}
        <div className="pr-16">
          <button
            onClick={() => {
              const keys = [
                "mm_role",
                "mm_librarian",
                "mm_participant_id",
                "mm_session_code",
                "mm_librarian_session_id",
                "mm_activity",
              ];
              keys.forEach((k) => localStorage.removeItem(k));
              router.push("/");
            }}
            className="px-3 py-1 border border-red-300 text-red-500 hover:bg-red-50 text-sm font-semibold rounded-lg transition-colors shrink-0"
          >
            Log Out
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 flex flex-col gap-6">
        {/* ── Session card (hidden when active session exists for Create Activity) ── */}
        <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold text-gray-700">
            {activeSession
              ? "Current Session"
              : sessionCreating
                ? "Generating…"
                : "Start a New Session"}
          </h2>

          {activeSession ? (
            <div className="flex flex-col items-center gap-3 py-4">
              <span className="text-7xl font-extrabold tracking-widest text-violet-600 tabular-nums">
                {activeSession.code}
              </span>
              <p className="text-sm text-gray-400">
                Share this code with your participants
              </p>
              <div className="flex gap-3 mt-2">
                <button
                  onClick={handleCloseSession}
                  disabled={sessionClosing}
                  className="px-6 py-2.5 bg-red-100 text-red-600 hover:bg-red-200 disabled:opacity-50 font-semibold rounded-xl text-base transition-colors"
                >
                  {sessionClosing ? "Closing…" : "Close Session"}
                </button>
                <button
                  onClick={() => router.push(`/session/${activeSession.code}`)}
                  className="px-6 py-2.5 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl text-base transition-colors"
                >
                  View Session
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-gray-600">
                  Activity
                </label>
                <select
                  value={selectedActivityId}
                  onChange={(e) => setSelectedActivityId(e.target.value)}
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-base outline-none focus:border-violet-400 transition-colors bg-white"
                >
                  <option value="">-- Select an activity --</option>
                  {activities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.librarianId ? `⭐ ${a.title}` : a.title}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-400">
                  * An activity is required to start a session
                </p>
              </div>
              <button
                onClick={handleCreateSession}
                disabled={
                  sessionCreating || !librarianId || !selectedActivityId
                }
                className="self-start px-6 py-2.5 bg-violet-500 hover:bg-violet-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-base transition-colors"
              >
                {sessionCreating ? "Generating…" : "Generate Session Code"}
              </button>
            </div>
          )}
        </div>

        {/* ── Create Custom Activity (hidden while a session is active) ── */}
        {!activeSession && (
          <CreateActivityCard
            librarianId={librarianId}
            onCreated={(activity) =>
              setActivities((prev) => [...prev, activity])
            }
          />
        )}

        {/* ── My Activities (hidden while a session is active) ── */}
        {!activeSession && (
          <MyActivitiesCard
            librarianId={librarianId}
            totalCount={activities.length}
            onDeleted={(id) =>
              setActivities((prev) => prev.filter((a) => a.id !== id))
            }
            onUpdated={(updated) =>
              setActivities((prev) =>
                prev.map((a) => (a.id === updated.id ? updated : a)),
              )
            }
          />
        )}

        {/* Note to child */}
        {/* <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold text-gray-700">Send a Note to Child</h2>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && note.trim()) {
                console.log('Note to child:', note)
                setNote('')
              }
            }}
            placeholder="Type a note for the child..."
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-violet-400 transition-colors"
          />
          <button
            onClick={() => {
              if (!note.trim()) return
              console.log('Note to child:', note)
              setNote('')
            }}
            className="self-end px-5 py-2.5 bg-violet-500 text-white rounded-xl font-semibold hover:bg-violet-400 transition-colors text-base"
          >
            Send Note
          </button>
        </div> */}

        {/* ── Session history ───────────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold text-gray-700">Your Sessions</h2>
          {sessions.length === 0 ? (
            <p className="text-base text-gray-400 italic">
              No sessions yet. Generate a session code above to get started.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-gray-100">
              {sessions.map((s) => (
                <li
                  key={s.id}
                  onClick={() => router.push(`/session/${s.code}`)}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0 cursor-pointer hover:bg-gray-50 rounded-xl px-2 -mx-2 transition-colors"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xl font-extrabold text-gray-800">
                        {s.code}
                      </span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          s.status === "ACTIVE"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                    {s.activity && (
                      <span className="text-sm text-gray-500 truncate">
                        {s.activity.title}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="text-sm font-semibold text-gray-700">
                        {s.participantCount} participant
                        {s.participantCount !== 1 ? "s" : ""}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(s.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    {s.status === "CLOSED" && (
                      <button
                        onClick={(e) => handleExportSession(e, s.code)}
                        disabled={exportingSessionId === s.code}
                        className="border border-green-400 text-green-600 hover:bg-green-50 rounded px-2 py-1 text-xs disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        aria-label={`Export session ${s.code} data`}
                      >
                        {exportingSessionId === s.code ? "…" : "Export Data"}
                      </button>
                    )}
                    {s.status === "CLOSED" && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(s.id, s.code);
                        }}
                        disabled={deletingSessionId === s.id}
                        className="border border-red-300 text-red-400 hover:bg-red-50 rounded px-2 py-1 text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        aria-label={`Delete session ${s.code}`}
                      >
                        {deletingSessionId === s.id ? "…" : "🗑"}
                      </button>
                    )}
                    {/* <span className="text-gray-400 text-sm font-semibold">
                      View
                    </span> */}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}

// ─── Custom activity creator ──────────────────────────────────────────────────

const CATEGORIES = [
  {
    value: "MAKING",
    label: "🔨 Making",
    active: "bg-orange-500 text-white border-orange-500",
    inactive:
      "bg-white text-orange-600 border-orange-200 hover:border-orange-400",
  },
  {
    value: "CODING",
    label: "💻 Coding",
    active: "bg-blue-500 text-white border-blue-500",
    inactive: "bg-white text-blue-600 border-blue-200 hover:border-blue-400",
  },
  {
    value: "SCIENCE",
    label: "🔬 Science",
    active: "bg-green-500 text-white border-green-500",
    inactive: "bg-white text-green-600 border-green-200 hover:border-green-400",
  },
  {
    value: "ART",
    label: "🎨 Art",
    active: "bg-pink-500 text-white border-pink-500",
    inactive: "bg-white text-pink-600 border-pink-200 hover:border-pink-400",
  },
];

const TONES = [
  {
    value: "PLAYFUL",
    label: "🎉 Playful",
    desc: "Fun, energetic, lots of emojis and silly analogies",
  },
  {
    value: "GUIDED",
    label: "🧭 Guided",
    desc: "Step by step, patient, structured instructions",
  },
  {
    value: "CURIOUS",
    label: "🔍 Curious",
    desc: "Asks questions, encourages exploration and discovery",
  },
  {
    value: "SUPPORTIVE",
    label: "🌱 Supportive",
    desc: "Gentle and encouraging, great for beginners or shy kids",
  },
];

const CATEGORY_EMOJI: Record<string, string> = {
  MAKING: "🔨",
  CODING: "💻",
  SCIENCE: "🔬",
  ART: "🎨",
};

const CATEGORY_BADGE: Record<string, string> = {
  MAKING: "bg-orange-500 text-white",
  CODING: "bg-blue-500 text-white",
  SCIENCE: "bg-green-500 text-white",
  ART: "bg-pink-500 text-white",
};

const TONE_LABEL: Record<string, string> = {
  PLAYFUL: "🎉 Playful",
  GUIDED: "🧭 Guided",
  CURIOUS: "🔍 Curious",
  SUPPORTIVE: "🌱 Supportive",
};

function CreateActivityCard({
  librarianId,
  onCreated,
}: {
  librarianId: string | null;
  onCreated: (activity: Activity) => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [ageMin, setAgeMin] = useState(6);
  const [ageMax, setAgeMax] = useState(12);
  const [aiInstructions, setAiInstructions] = useState("");
  const [tone, setTone] = useState("SUPPORTIVE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  function resetForm() {
    setTitle("");
    setDescription("");
    setCategory("");
    setAgeMin(6);
    setAgeMax(12);
    setAiInstructions("");
    setTone("SUPPORTIVE");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          ageMin,
          ageMax,
          aiInstructions,
          tone,
          librarianId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create activity");
        return;
      }
      onCreated(data as Activity);
      resetForm();
      setOpen(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-4">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setError("");
        }}
        className="flex items-center gap-2 text-lg font-bold text-gray-700 hover:text-violet-600 transition-colors self-start"
      >
        <span
          className={`text-xl leading-none transition-transform duration-200 ${open ? "rotate-45" : ""}`}
        >
          ＋
        </span>
        Create Custom Activity
      </button>

      {!open && success && (
        <p className="text-sm text-green-700 font-semibold">
          ✅ Activity created! It will appear in your session dropdown.
        </p>
      )}

      {open && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 pt-1">
          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-600">
              Activity Name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Solar Powered Hot Dog Maker"
              required
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-base outline-none focus:border-violet-400 transition-colors"
            />
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-600">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe what children will do in this activity"
              required
              rows={2}
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-base outline-none focus:border-violet-400 transition-colors resize-none"
            />
          </div>

          {/* Category */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-gray-600">
              Category
            </label>
            <div className="flex gap-2 flex-wrap">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={`px-4 py-2 rounded-xl border-2 text-sm font-bold transition-colors ${
                    category === c.value ? c.active : c.inactive
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Age range */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-gray-600">
              Age Range
            </label>
            <div className="flex items-center gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-gray-400 font-medium">
                  Min Age
                </span>
                <input
                  type="number"
                  value={ageMin}
                  min={4}
                  max={12}
                  onChange={(e) => setAgeMin(Number(e.target.value))}
                  className="w-20 border-2 border-gray-200 rounded-xl px-3 py-2 text-base text-center outline-none focus:border-violet-400 transition-colors"
                />
              </div>
              <span className="text-gray-400 font-bold mt-5">—</span>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-gray-400 font-medium">
                  Max Age
                </span>
                <input
                  type="number"
                  value={ageMax}
                  min={4}
                  max={12}
                  onChange={(e) => setAgeMax(Number(e.target.value))}
                  className="w-20 border-2 border-gray-200 rounded-xl px-3 py-2 text-base text-center outline-none focus:border-violet-400 transition-colors"
                />
              </div>
            </div>
            <p className="text-xs text-gray-400">
              This activity is for ages {ageMin} to {ageMax}
            </p>
          </div>

          {/* AI Instructions */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-600">
              How should Sparky help with this activity?
            </label>
            <textarea
              value={aiInstructions}
              onChange={(e) => setAiInstructions(e.target.value)}
              placeholder="e.g. Guide the child step by step through building a simple circuit. Ask them to predict what will happen before each step. Celebrate every small success. If they get stuck, give a hint rather than the answer."
              required
              rows={4}
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-base outline-none focus:border-violet-400 transition-colors resize-none"
            />
            <p className="text-xs text-gray-400">
              These instructions tell Sparky exactly how to assist children
              during this activity.
            </p>
          </div>

          {/* Tone */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-gray-600">
              Sparky&apos;s Communication Tone
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TONES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTone(t.value)}
                  className={`flex flex-col gap-1 p-3 rounded-xl border-2 text-left transition-colors ${
                    tone === t.value
                      ? "border-violet-500 bg-violet-50"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <span className="text-sm font-bold text-gray-800">
                    {t.label}
                  </span>
                  <span className="text-xs text-gray-500 leading-snug">
                    {t.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-600 font-medium">{error}</p>}

          <button
            type="submit"
            disabled={loading || !librarianId}
            className="w-full py-3 bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white font-bold rounded-xl text-base transition-colors"
          >
            {loading ? "Saving…" : "Save Activity"}
          </button>
        </form>
      )}
    </div>
  );
}

// ─── My Activities card ───────────────────────────────────────────────────────

function MyActivitiesCard({
  librarianId,
  totalCount,
  onDeleted,
  onUpdated,
}: {
  librarianId: string | null;
  totalCount: number;
  onDeleted: (id: string) => void;
  onUpdated: (a: Activity) => void;
}) {
  const [open, setOpen] = useState(false);
  const [allActivities, setAllActivities] = useState<FullActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedActivityId, setExpandedActivityId] = useState<string | null>(
    null,
  );

  async function fetchActivities() {
    if (!librarianId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/activities?librarianId=${librarianId}`);
      const data = await res.json();
      if (Array.isArray(data)) setAllActivities(data as FullActivity[]);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }

  function handleToggle() {
    if (!open) fetchActivities();
    setOpen((o) => !o);
  }

  function handleRowClick(a: FullActivity) {
    if (editingId === a.id) setEditingId(null);
    setExpandedActivityId((prev) => (prev === a.id ? null : a.id));
  }

  async function handleDelete(a: FullActivity) {
    if (!librarianId) return;
    if (
      !window.confirm(
        `Are you sure you want to delete "${a.title}"? This cannot be undone.`,
      )
    )
      return;
    setDeletingId(a.id);
    try {
      const res = await fetch(`/api/activities/${a.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ librarianId }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Failed to delete activity");
        return;
      }
      setAllActivities((prev) => prev.filter((x) => x.id !== a.id));
      onDeleted(a.id);
    } catch {
      alert("Could not connect. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  function handleSaved(updated: FullActivity) {
    setAllActivities((prev) =>
      prev.map((x) => (x.id === updated.id ? updated : x)),
    );
    onUpdated({
      id: updated.id,
      title: updated.title,
      category: updated.category,
      librarianId: updated.librarianId,
    });
    setEditingId(null);
  }

  const displayCount = open ? allActivities.length : totalCount;

  return (
    <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-4">
      <button
        type="button"
        onClick={handleToggle}
        className="flex items-center gap-2 text-lg font-bold text-gray-700 hover:text-violet-600 transition-colors self-start"
      >
        📋 My Activities ({displayCount})
        <span
          className={`text-base leading-none transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        >
          ▾
        </span>
      </button>

      {open && (
        <div className="flex flex-col gap-2">
          {loading ? (
            <p className="text-sm text-gray-400">Loading…</p>
          ) : allActivities.length === 0 ? (
            <p className="text-sm text-gray-400 italic">No activities found.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-gray-100">
              {allActivities.map((a) => (
                <li key={a.id} className="flex flex-col first:pt-0 last:pb-0">
                  {/* ── Row header ── */}
                  <div
                    onClick={() => handleRowClick(a)}
                    className="flex items-center justify-between gap-3 py-3 px-1 -mx-1 cursor-pointer hover:bg-gray-50 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs text-gray-400 shrink-0 w-3 text-center">
                        {expandedActivityId === a.id ? "▼" : "▶"}
                      </span>
                      <span className="text-xl shrink-0">
                        {CATEGORY_EMOJI[a.category] ?? "📌"}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-gray-800 text-sm leading-tight truncate">
                          {a.title}
                        </span>
                        <span className="text-xs text-gray-400">
                          Ages {a.ageMin}–{a.ageMax}
                        </span>
                      </div>
                      {a.librarianId === null ? (
                        <span className="text-xs font-bold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full shrink-0">
                          Default
                        </span>
                      ) : (
                        <span className="text-xs font-bold bg-violet-100 text-violet-600 px-2 py-0.5 rounded-full shrink-0">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {a.librarianId === null ? (
                        <span
                          className="text-gray-300 text-base"
                          title="Default activities cannot be edited"
                        >
                          🔒
                        </span>
                      ) : (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingId(editingId === a.id ? null : a.id);
                            }}
                            className="border border-blue-300 text-blue-500 hover:bg-blue-50 rounded px-2 py-1 text-xs font-semibold transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(a);
                            }}
                            disabled={deletingId === a.id}
                            className="border border-red-300 text-red-400 hover:bg-red-50 rounded px-2 py-1 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            {deletingId === a.id ? "…" : "🗑"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* ── Detail panel ── */}
                  {expandedActivityId === a.id && editingId !== a.id && (
                    <div className="bg-gray-50 border-t border-gray-200 rounded-b-xl px-4 py-4 mb-2 flex flex-col gap-3">
                      <p className="font-bold text-gray-900 text-base">
                        {a.title}
                      </p>

                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${CATEGORY_BADGE[a.category] ?? "bg-gray-200 text-gray-700"}`}
                        >
                          {CATEGORY_EMOJI[a.category]}{" "}
                          {a.category.charAt(0) +
                            a.category.slice(1).toLowerCase()}
                        </span>
                        <span className="text-sm text-gray-600">
                          👶 Ages {a.ageMin} to {a.ageMax}
                        </span>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-bold uppercase tracking-wide text-gray-400">
                          Description
                        </span>
                        <p className="text-sm text-gray-700 leading-relaxed">
                          {a.description}
                        </p>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-bold uppercase tracking-wide text-gray-400">
                          Sparky&apos;s Instructions
                        </span>
                        <div className="bg-blue-50 rounded-xl px-4 py-3 flex gap-2 items-start">
                          <span className="text-lg shrink-0">🤖</span>
                          <p className="text-sm text-blue-900 leading-relaxed">
                            {a.aiInstructions
                              ? a.aiInstructions
                              : "Sparky will use general maker learning guidance for this activity."}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-bold uppercase tracking-wide text-gray-400">
                          Communication Tone
                        </span>
                        <span className="self-start text-xs font-bold bg-violet-100 text-violet-700 px-3 py-1 rounded-full">
                          {a.tone
                            ? (TONE_LABEL[a.tone] ?? a.tone)
                            : "🌱 Supportive (default)"}
                        </span>
                      </div>

                      {a.librarianId !== null && (
                        <p className="text-xs text-gray-400">
                          Created:{" "}
                          {new Date(a.createdAt).toLocaleDateString([], {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </p>
                      )}

                      {a.librarianId === null && (
                        <p className="text-xs text-gray-500">
                          🔒 This is a default activity and cannot be edited or
                          deleted
                        </p>
                      )}
                    </div>
                  )}

                  {/* ── Edit form ── */}
                  {editingId === a.id && librarianId && (
                    <EditActivityForm
                      activity={a}
                      librarianId={librarianId}
                      onSaved={handleSaved}
                      onCancel={() => setEditingId(null)}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Inline edit form ─────────────────────────────────────────────────────────

function EditActivityForm({
  activity,
  librarianId,
  onSaved,
  onCancel,
}: {
  activity: FullActivity;
  librarianId: string;
  onSaved: (updated: FullActivity) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(activity.title);
  const [description, setDescription] = useState(activity.description);
  const [category, setCategory] = useState(activity.category);
  const [ageMin, setAgeMin] = useState(activity.ageMin);
  const [ageMax, setAgeMax] = useState(activity.ageMax);
  const [aiInstructions, setAiInstructions] = useState(
    activity.aiInstructions ?? "",
  );
  const [tone, setTone] = useState(activity.tone ?? "SUPPORTIVE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/activities/${activity.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          librarianId,
          title,
          description,
          category,
          ageMin,
          ageMax,
          aiInstructions,
          tone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update activity");
        return;
      }
      setSaved(true);
      setTimeout(() => onSaved(data as FullActivity), 800);
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 mt-3 pt-3 border-t border-gray-100"
    >
      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-gray-600">
          Activity Name
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-base outline-none focus:border-violet-400 transition-colors"
        />
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-gray-600">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          rows={2}
          className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-base outline-none focus:border-violet-400 transition-colors resize-none"
        />
      </div>

      {/* Category */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-gray-600">Category</label>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={`px-4 py-2 rounded-xl border-2 text-sm font-bold transition-colors ${
                category === c.value ? c.active : c.inactive
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Age range */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-gray-600">Age Range</label>
        <div className="flex items-center gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-gray-400 font-medium">Min Age</span>
            <input
              type="number"
              value={ageMin}
              min={4}
              max={12}
              onChange={(e) => setAgeMin(Number(e.target.value))}
              className="w-20 border-2 border-gray-200 rounded-xl px-3 py-2 text-base text-center outline-none focus:border-violet-400 transition-colors"
            />
          </div>
          <span className="text-gray-400 font-bold mt-5">—</span>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-gray-400 font-medium">Max Age</span>
            <input
              type="number"
              value={ageMax}
              min={4}
              max={12}
              onChange={(e) => setAgeMax(Number(e.target.value))}
              className="w-20 border-2 border-gray-200 rounded-xl px-3 py-2 text-base text-center outline-none focus:border-violet-400 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* AI Instructions */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-gray-600">
          How should Sparky help with this activity?
        </label>
        <textarea
          value={aiInstructions}
          onChange={(e) => setAiInstructions(e.target.value)}
          required
          rows={3}
          className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-base outline-none focus:border-violet-400 transition-colors resize-none"
        />
      </div>

      {/* Tone */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-gray-600">
          Sparky&apos;s Communication Tone
        </label>
        <div className="grid grid-cols-2 gap-2">
          {TONES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTone(t.value)}
              className={`flex flex-col gap-1 p-3 rounded-xl border-2 text-left transition-colors ${
                tone === t.value
                  ? "border-violet-500 bg-violet-50"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <span className="text-sm font-bold text-gray-800">{t.label}</span>
              <span className="text-xs text-gray-500 leading-snug">
                {t.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600 font-medium">{error}</p>}
      {saved && (
        <p className="text-sm text-green-700 font-semibold">✅ Saved!</p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-colors"
        >
          {loading ? "Saving…" : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-sm transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
