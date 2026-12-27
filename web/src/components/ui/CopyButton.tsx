"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Copy } from "lucide-react";

interface CopyButtonProps {
  readonly text: string;
  readonly label?: string;
  readonly ariaLabel?: string;
  readonly variant?: "light" | "dark";
  readonly className?: string;
}

type CopyStatus = "idle" | "copied" | "failed";

function copyWithExecCommand(text: string): boolean {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}

export function CopyButton({
  text,
  label = "Copy",
  ariaLabel,
  variant = "light",
  className = "",
}: CopyButtonProps) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const scheduleReset = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setStatus("idle");
      timerRef.current = null;
    }, 1800);
  };

  const handleCopy = async () => {
    let succeeded = false;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        succeeded = true;
      } catch {
        succeeded = copyWithExecCommand(text);
      }
    } else if (typeof document !== "undefined") {
      succeeded = copyWithExecCommand(text);
    }

    setStatus(succeeded ? "copied" : "failed");
    scheduleReset();
  };

  const styles =
    variant === "dark"
      ? "border-white/15 bg-white/10 text-white/90 hover:bg-white/15 hover:text-white"
      : "border-ink/[0.1] bg-white text-ink-secondary hover:border-ink/25 hover:text-ink";

  const accessibleName =
    status === "copied"
      ? "Copied to clipboard"
      : status === "failed"
        ? "Copy failed"
        : (ariaLabel ?? label);

  return (
    <span className="inline-flex shrink-0 items-center">
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={accessibleName}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11.5px] font-medium transition-colors ${styles} ${className}`}
      >
        {status === "copied" ? (
          <>
            <Check
              className="h-3.5 w-3.5 text-emerald-500"
              aria-hidden="true"
            />
            <span>Copied</span>
          </>
        ) : status === "failed" ? (
          <>
            <AlertCircle
              className="h-3.5 w-3.5 text-amber-500"
              aria-hidden="true"
            />
            <span>Copy failed</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{label}</span>
          </>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {status === "copied"
          ? "Copied to clipboard"
          : status === "failed"
            ? "Could not copy to clipboard"
            : ""}
      </span>
    </span>
  );
}
