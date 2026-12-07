import { useEffect, useRef } from "react";
import { supabase } from "../services/supabase";

export default function useRealtimeRefresh(tables, onChange, { pollMs = 15000 } = {}) {
  const cb = useRef(onChange);
  cb.current = onChange;
  const key = tables.join(",");

  useEffect(() => {
    if (!supabase) return;
    let timer = null;
    const fire = () => {
      clearTimeout(timer);
      timer = setTimeout(() => cb.current?.(), 400);
    };

    const channel = supabase.channel(`live-${key}-${Math.random().toString(36).slice(2, 8)}`);
    tables.forEach((table) =>
      channel.on("postgres_changes", { event: "*", schema: "public", table }, fire)
    );
    channel.subscribe();

    const poll = setInterval(() => {
      if (document.visibilityState === "visible") cb.current?.();
    }, pollMs);
    const onVisible = () => document.visibilityState === "visible" && cb.current?.();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [key, pollMs]); // eslint-disable-line react-hooks/exhaustive-deps
}