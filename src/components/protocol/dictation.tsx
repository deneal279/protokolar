"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { cn } from "@/lib/utils";

type SR = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

/** Tlačítko mikrofonu (Web Speech API). Kde prohlížeč neumí, nezobrazí se – stačí diktování z klávesnice. */
export function DictateButton({ onText, className }: { onText: (text: string) => void; className?: string }) {
  const [supported, setSupported] = useState(false);
  const [on, setOn] = useState(false);
  const rec = useRef<SR | null>(null);

  useEffect(() => {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(Boolean(W.SpeechRecognition || W.webkitSpeechRecognition));
  }, []);

  function toggle() {
    if (on) {
      rec.current?.stop();
      return;
    }
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "cs-CZ";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      let t = "";
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
      if (t.trim()) onText(t.trim());
    };
    r.onend = () => setOn(false);
    r.onerror = () => setOn(false);
    rec.current = r;
    r.start();
    setOn(true);
  }

  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={on ? "Zastavit diktování" : "Diktovat"}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full border-2",
        on ? "animate-pulse border-danger-600 bg-danger-50 text-danger-700" : "border-border bg-white text-primary-700",
        className,
      )}
    >
      {on ? <MicOff className="size-5" /> : <Mic className="size-5" />}
    </button>
  );
}
