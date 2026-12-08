import { useEffect, useRef, useState } from "react";
import { Bot, MessageSquare, Send, Sparkles, Trash2, X } from "lucide-react";
import { supabase } from "../../../services/supabase";
import { useAuth } from "../../../store/AuthContext";

const SUGGESTIONS = {
  admin: [
    "Total students aur teachers kitne hain?",
    "Department wise students batao",
    "Latest announcements kya hain?",
  ],
  teacher: [
    "Mere assigned courses kaun se hain?",
    "Mere upcoming assignments aur notices batao",
    "Latest announcements kya hain?",
  ],
  student: [
    "Meri attendance aur results ka summary batao",
    "Kya mere fees pending hain?",
    "Latest notices aur events kya hain?",
  ],
};

const GREETING = (name) =>
  `Assalam-o-Alaikum${name ? ` ${name}` : ""}! Main PU Dashboard AI Assistant hun. Aap mujh se live data, courses, fees ya announcements ke bare mein pooch sakte hain.`;

export default function ChatWidget() {
  const { user } = useAuth();
  const firstName = user?.name?.split(" ")[0] ?? "";

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);

  const [pos, setPos] = useState(() => {
    if (typeof window === "undefined") return { x: 16, y: 16 };
    return { x: Math.max(12, window.innerWidth - 150), y: Math.max(12, window.innerHeight - 80) };
  });

  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const rootRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, loading]);

  function clamp(x, y) {
    const box = rootRef.current;
    const w = box ? box.offsetWidth : 140;
    const h = box ? box.offsetHeight : 48;
    return {
      x: Math.min(Math.max(8, x), Math.max(8, window.innerWidth - w - 8)),
      y: Math.min(Math.max(8, y), Math.max(8, window.innerHeight - h - 8)),
    };
  }

  useEffect(() => {
    function onMove(e) {
      const d = dragRef.current;
      if (!d.active) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true;
      setPos(clamp(d.origX + dx, d.origY + dy));
    }
    function onUp() {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      setPos((p) => clamp(p.x, p.y));
    }
    function onResize() {
      setPos((p) => clamp(p.x, p.y));
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // Panel khulne/band hone par box viewport ke andar rakho
  useEffect(() => {
    const id = requestAnimationFrame(() => setPos((p) => clamp(p.x, p.y)));
    return () => cancelAnimationFrame(id);
  }, [open]);

  function startDrag(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest("[data-nodrag]")) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  }

  function handleToggleClick() {
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    setOpen((o) => !o);
  }

  async function sendMessage(text) {
    const content = text.trim();
    if (!content || loading) return;

    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      if (!supabase) throw new Error("Supabase configure nahi hai.");
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Session expire ho gaya. Dobara login karein.");

      const res = await fetch("/.netlify/functions/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content })) }),
      });

      const raw = await res.text();
      let data = null;
      try {
        data = raw ? JSON.parse(raw) : null;
      } catch {
        data = null;
      }
      if (!data) {
        throw new Error(
          raw.trim().startsWith("<")
            ? "AI server nahi mila. Local par 'npx netlify dev' chalayein ya Netlify par deploy karein."
            : `Server se khali jawab aaya (status ${res.status}).`
        );
      }
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);

      setMessages((m) => [...m, { role: "assistant", content: data.reply || "Jawab nahi mil saka." }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  const suggestions = SUGGESTIONS[user?.role] ?? SUGGESTIONS.student;
  const openBelow = typeof window !== "undefined" ? pos.y < window.innerHeight * 0.45 : false;

  const panel = open && (
    <div className="flex h-[480px] w-[360px] max-w-[calc(100vw-16px)] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#13151b]">
      <div
        onPointerDown={startDrag}
        title="Header ko drag karke chat box move karein"
        style={{ touchAction: "none" }}
        className="flex cursor-grab select-none items-center justify-between border-b border-stone-200 bg-gradient-to-r from-stone-900 to-stone-800 px-4 py-3 text-white active:cursor-grabbing dark:border-white/10"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-xl bg-brand text-white">
            <Bot size={17} />
          </span>
          <div>
            <p className="flex items-center gap-1 text-sm font-bold">
              PU Live AI Assistant <Sparkles size={12} className="text-brand" />
            </p>
            <p className="text-[11px] capitalize text-white/60">Live Database · {user?.role} mode</p>
          </div>
        </div>
        <div className="flex items-center gap-1" data-nodrag>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              title="Clear chat"
              aria-label="Clear chat"
              className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <Trash2 size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close chat"
            className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <div className="flex justify-start">
          <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-stone-100 px-3.5 py-2.5 text-xs leading-relaxed text-stone-800 dark:bg-white/[0.08] dark:text-stone-100">
            {GREETING(firstName)}
          </div>
        </div>

        {messages.length === 0 && (
          <div className="space-y-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => sendMessage(s)}
                className="block w-full rounded-xl bg-stone-100 px-3 py-2 text-left text-xs font-medium text-stone-700 transition hover:bg-stone-200 dark:bg-white/[0.06] dark:text-stone-200 dark:hover:bg-white/10"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                m.role === "user"
                  ? "bg-brand text-white"
                  : "bg-stone-100 text-stone-800 dark:bg-white/[0.08] dark:text-stone-100"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}

        {loading && <p className="text-xs text-stone-400">Checking live data...</p>}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex gap-2 border-t border-stone-200 p-3 dark:border-white/10"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about students, teachers..."
          className="h-10 min-w-0 flex-1 rounded-xl bg-stone-100 px-3 text-xs text-stone-900 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-brand/30 dark:bg-[#1e2330] dark:text-stone-100"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="flex h-10 items-center gap-1 rounded-xl bg-brand px-3.5 text-xs font-bold text-white transition hover:bg-brand-hover disabled:opacity-50"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );

  const toggle = (
    <button
      type="button"
      onPointerDown={startDrag}
      onClick={handleToggleClick}
      title="Kahin bhi drag karein, click se open/close"
      style={{ touchAction: "none" }}
      className="flex cursor-grab select-none items-center gap-2 rounded-full bg-brand px-4 py-3 text-xs font-bold text-white shadow-xl shadow-brand/35 transition hover:scale-105 active:cursor-grabbing active:scale-95"
    >
      {open ? <X size={16} /> : <MessageSquare size={16} />}
      <span>{open ? "Hide Chat" : "AI Assistant"}</span>
    </button>
  );

  return (
    <div
      ref={rootRef}
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
      className="fixed z-[99999] flex max-w-[calc(100vw-16px)] flex-col items-end gap-2 font-sans"
    >
      {openBelow ? (
        <>
          {toggle}
          {panel}
        </>
      ) : (
        <>
          {panel}
          {toggle}
        </>
      )}
    </div>
  );
}