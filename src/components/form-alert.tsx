import { ErrorIcon } from "@/components/error-icon";

// What went wrong with a submitted form, above its fields. Forms move focus here.
export function FormAlert({ ref, children }: { ref: React.Ref<HTMLDivElement>; children: React.ReactNode }) {
  return (
    <div className="acme-alert acme-alert--danger" role="alert" tabIndex={-1} ref={ref}>
      <span className="acme-alert__icon">
        <ErrorIcon size={16} />
      </span>
      <p className="s-strong">{children}</p>
    </div>
  );
}
