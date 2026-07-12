"use client";

import { useEffect, useRef, useState } from "react";
import { copyToClipboard } from "@/lib/export/copy-to-clipboard";

interface CopyButtonProps {
  // 클릭 시점에 최신 텍스트를 읽도록 값이 아닌 함수로 받는다.
  getText: () => string;
  label: string;
  className?: string;
}

const DEFAULT_CLASS =
  "rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

export default function CopyButton({ getText, label, className }: CopyButtonProps) {
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  async function handleClick() {
    const result = await copyToClipboard(getText());
    setFeedback({ type: result.success ? "success" : "error", message: result.message });

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setFeedback(null), 2000);
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <button type="button" onClick={handleClick} className={className ?? DEFAULT_CLASS}>
        {label}
      </button>
      {feedback && (
        <span
          role="status"
          className={`text-xs ${feedback.type === "success" ? "text-emerald-600" : "text-red-600"}`}
        >
          {feedback.message}
        </span>
      )}
    </span>
  );
}
