import type { ButtonHTMLAttributes, ReactNode } from "react";

export const Panel = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <section
    className={`rounded-xl border border-line bg-surface p-4 sm:p-5 ${className}`}
  >
    {children}
  </section>
);

export const SectionTitle = ({
  step,
  title,
  description,
}: {
  step?: number;
  title: string;
  description: string;
}) => (
  <div className="mb-4 flex gap-3">
    {step != null ? (
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-ink text-[11px] font-semibold text-white">
        {step}
      </span>
    ) : null}
    <div className="min-w-0">
      <h2 className="text-base font-semibold tracking-tight text-ink">{title}</h2>
      <p className="mt-1 text-sm leading-5 text-muted">{description}</p>
    </div>
  </div>
);

export const EmptyNote = ({ children }: { children: ReactNode }) => (
  <p className="rounded-lg border border-dashed border-line bg-wash/70 px-3.5 py-3 text-sm text-muted">
    {children}
  </p>
);

export const Skeleton = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse rounded-md bg-line/80 ${className}`} aria-hidden />
);

export const StatusPill = ({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "good" | "warn" | "bad";
  children: ReactNode;
}) => {
  const tones = {
    neutral: "bg-wash text-ink ring-line",
    good: "bg-accent-soft text-accent ring-accent/20",
    warn: "bg-warn-soft text-warn ring-warn/20",
    bad: "bg-rose-50 text-danger ring-rose-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success";
};

export const Button = ({
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonProps) => {
  const variants = {
    primary: "bg-ink text-white hover:bg-ink/90",
    secondary: "border border-line bg-surface text-ink hover:bg-wash",
    ghost: "border border-line bg-transparent text-ink hover:bg-wash",
    danger: "bg-danger text-white hover:bg-danger/90",
    success: "bg-accent text-white hover:bg-accent/90",
  };

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export const FieldLabel = ({ children }: { children: ReactNode }) => (
  <span className="text-sm font-medium text-ink">{children}</span>
);
