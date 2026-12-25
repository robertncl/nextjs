import { StatusIcon } from "@/components/status-icon";

// The icon that goes with every error message, so errors never rely on colour alone.
export function ErrorIcon({ size = 12 }: { size?: number }) {
  return <StatusIcon status="danger" size={size} label="Error" />;
}
