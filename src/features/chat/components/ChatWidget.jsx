import React, { useState, useRef, useEffect } from "react";

const QUICK_PROMPTS = [
  "Total students aur teachers kitne hain?",
  "Physics department ke students batao",
  "Latest announcements kya hain?",
];

export default function ChatWidget({ userContext = null }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Assalam-o-Alaikum! Main PU Dashboard AI Assistant hun. Aap mujh se students, teachers, courses, ya announcements ke bare mein pooch sakte hain.",
    },
  ]);

  const [pos, setPos] = useState(() => {
    if (typeof window === "undefined") return { x: 16, y: 16 };
    return {
      x: Math.max(12, window.innerWidth - 150),
      y: 16,
    };
  });

  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const rootRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    function clampToViewport() {
      const box = rootRef.current;
      const w = box ? box.offsetWidth : 130;
      const h = box ? box.offsetHeight : 44;
      const maxX = Math.max(8, window.innerWidth - w - 8);
      const maxY = Math.max(8, window.innerHeight - h - 8);
      setPos((prev) => ({
        x: Math.min(Math.max(8, prev.x), maxX),
        y: Math.min(Math.max(8, prev.y), maxY),
      }));
    }

    function onWindowPointerMove(e) {
      const d = dragRef.current;
      if (!d.active) return;

      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        d.moved = true;
      }

      const box = rootRef.current;
      const w = box ? box.offsetWidth : 130;
      const h = box ? box.offsetHeight : 44;
      const maxX = Math.max(8, window.innerWidth - w - 8);
      const maxY = Math.max(8, window.innerHeight - h - 8);

      setPos({
        x: Math.min(Math.max(8, d.origX + dx), maxX),
        y: Math.min(Math.max(8, d.origY + dy), maxY),
      });
    }

    function onWindowPointerUp() {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      clampToViewport();
    }

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerUp);
    window.addEventListener("resize", clampToViewport);

    return () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerUp);
      window.removeEventListener("resize", clampToViewport);
    };
  }, []);

  useEffect(() => {
    const box = rootRef.current;
    if (!box) return;
    const w = box.offsetWidth;
    const h = box.offsetHeight;
    const maxX = Math.max(8, window.innerWidth - w - 8);
    const maxY = Math.max(8, window.innerHeight - h - 8);
    setPos((prev) => ({
      x: Math.min(Math.max(8, prev.x), maxX),
      y: Math.min(Math.max(8, prev.y), maxY),
    }));
  }, [open]);

  function startDrag(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest("button, input, textarea")) return;

    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  }

  function handleButtonPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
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
    setOpen((prev) => !prev);
  }

  async function sendMessage(text) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextMessages = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/.netlify/functions/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages,
          userContext,
        }),
      });

      const rawText = await res.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(rawText || `Server returned status ${res.status}`);
      }

      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply || "No response received." },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Error: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendMessage(input);
  }

  const openBelow =
    typeof window !== "undefined" ? pos.y < window.innerHeight * 0.45 : true;

  return (
    <div
      ref={rootRef}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        touchAction: "none",
      }}
      className="fixed z-[99999] max-w-[calc(100vw-16px)] font-sans"
    >
      {open && openBelow && (
        <div className="mb-2 w-[340px] max-w-[calc(100vw-16px)] rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col">
          <div
            onPointerDown={startDrag}
            title="Drag header to move chat box"
            className="bg-slate-900 text-white px-3.5 py-2.5 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
          >
            <div>
              <div className="text-sm font-semibold leading-tight">PU Live AI Assistant</div>
              <div className="text-[11px] text-sky-300">Drag header • Live Database</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-300 hover:text-white text-sm px-2 py-1"
              aria-label="Close chat"
            >
              ✕
            </button>
          </div>

          <div className="h-72 overflow-y-auto p-3 space-y-2.5 bg-slate-50">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={idx}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                      isUser
                        ? "bg-sky-600 text-white"
                        : "bg-white text-slate-800 border border-slate-200"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs text-slate-500">
                  Checking live data...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="px-2 py-1.5 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="shrink-0 rounded-full bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 px-2.5 py-1 text-[11px] border border-slate-200 transition"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="p-2 bg-white border-t border-slate-200 flex gap-1.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about students, teachers..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-sky-600"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="shrink-0 rounded-lg bg-slate-900 hover:bg-sky-700 disabled:opacity-50 text-white px-3 py-1.5 text-xs font-medium transition"
            >
              Send
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onPointerDown={handleButtonPointerDown}
        onClick={handleToggleClick}
        title="Drag anywhere, click to open/close"
        className="flex items-center gap-2 rounded-full bg-slate-900 hover:bg-sky-700 text-white px-4 py-2 text-xs font-semibold shadow-lg cursor-grab active:cursor-grabbing select-none transition"
      >
        <span className="h-2 w-2 rounded-full bg-sky-400" />
        <span>{open ? "Hide Chat" : "AI Assistant"}</span>
      </button>

      {open && !openBelow && (
        <div className="mt-2 w-[340px] max-w-[calc(100vw-16px)] rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col">
          <div
            onPointerDown={startDrag}
            title="Drag header to move chat box"
            className="bg-slate-900 text-white px-3.5 py-2.5 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
          >
            <div>
              <div className="text-sm font-semibold leading-tight">PU Live AI Assistant</div>
              <div className="text-[11px] text-sky-300">Drag header • Live Database</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-300 hover:text-white text-sm px-2 py-1"
              aria-label="Close chat"
            >
              ✕
            </button>
          </div>

          <div className="h-72 overflow-y-auto p-3 space-y-2.5 bg-slate-50">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={idx}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                      isUser
                        ? "bg-sky-600 text-white"
                        : "bg-white text-slate-800 border border-slate-200"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs text-slate-500">
                  Checking live data...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="px-2 py-1.5 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="shrink-0 rounded-full bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 px-2.5 py-1 text-[11px] border border-slate-200 transition"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="p-2 bg-white border-t border-slate-200 flex gap-1.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about students, teachers..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-sky-600"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="shrink-0 rounded-lg bg-slate-900 hover:bg-sky-700 disabled:opacity-50 text-white px-3 py-1.5 text-xs font-medium transition"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}