// The icon that goes with every error message, so errors never rely on colour alone.
export function ErrorIcon() {
  return (
    <svg
      role="img"
      aria-label="Error"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="square"
    >
      <rect x="3" y="3" width="18" height="18" />
      <path d="M12 7v6" />
      <path d="M12 17v.01" />
    </svg>
  );
}
