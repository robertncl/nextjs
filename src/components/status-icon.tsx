// The design system's status glyphs. One goes with every badge, alert and error
// message, so status never relies on colour alone.
const GLYPHS = {
  success: <path d="M20 6 9 17l-5-5" />,
  warning: (
    <>
      <path d="M12 3 2 20h20L12 3z" />
      <path d="M12 10v4" />
      <path d="M12 17h.01" />
    </>
  ),
  info: (
    <>
      <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </>
  ),
  danger: (
    <>
      <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" />
      <path d="M15 9l-6 6" />
      <path d="M9 9l6 6" />
    </>
  ),
};

export type Status = keyof typeof GLYPHS;

export function StatusIcon({ status, size = 16, label }: { status: Status; size?: number; label?: string }) {
  return (
    <svg
      className="acme-status-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={size < 16 ? 2.25 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {GLYPHS[status]}
    </svg>
  );
}

export function Badge({ status, children }: { status: Status; children: React.ReactNode }) {
  return (
    <span className={`acme-badge acme-badge--${status}`}>
      <StatusIcon status={status} size={12} />
      {children}
    </span>
  );
}
