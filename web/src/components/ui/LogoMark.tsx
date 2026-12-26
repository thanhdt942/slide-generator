interface LogoMarkProps {
  readonly className?: string;
}

export function LogoMark({ className = "h-7 w-7" }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2"
        y="4"
        width="28"
        height="24"
        rx="7"
        fill="#141519"
      />
      <rect
        x="6.5"
        y="8.5"
        width="13"
        height="9"
        rx="2.2"
        fill="#FFFFFF"
        fillOpacity="0.92"
      />
      <rect
        x="12.5"
        y="14.5"
        width="13"
        height="9"
        rx="2.2"
        fill="#4F46E5"
      />
      <circle cx="16.5" cy="19" r="1.4" fill="#FFFFFF" />
      <rect
        x="19.2"
        y="18.1"
        width="4.2"
        height="1.8"
        rx="0.9"
        fill="#E0E7FF"
      />
    </svg>
  );
}
