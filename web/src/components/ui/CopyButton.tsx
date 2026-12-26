"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyButtonProps {
  readonly text: string;
  readonly label?: string;
  readonly variant?: "light" | "dark";
  readonly className?: string;
}

export function CopyButton({
  text,
  label = "Copy",
  variant = "light",
  className = "",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored gracefully when clipboard permissions are unavailable
    }
  };

  const styles =
    variant === "dark"
      ? "border-white/15 bg-white/10 text-white/90 hover:bg-white/15 hover:text-white"
      : "border-ink/[0.1] bg-white text-ink-secondary hover:border-ink/25 hover:text-ink";

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={copied ? "Copied to clipboard" : `${label} command`}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11.5px] font-medium transition-colors ${styles} ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
