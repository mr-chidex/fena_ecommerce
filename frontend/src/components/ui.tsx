import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rise-in rounded-2xl border border-line/80 bg-surface/95 p-4 shadow-[0_10px_30px_rgba(20,33,43,0.04)] sm:p-5 ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-semibold tracking-tight text-ink">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
    </div>
  );
}

export function StatusPill({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "good" | "warn" | "bad";
  children: ReactNode;
}) {
  const tones = {
    neutral: "bg-wash text-ink ring-line",
    good: "bg-accent-soft text-accent ring-accent/20",
    warn: "bg-warn-soft text-warn ring-warn/20",
    bad: "bg-rose-50 text-danger ring-rose-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success";
};

export function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary: "bg-ink text-white hover:bg-ink/90",
    secondary: "border border-line bg-surface text-ink hover:border-ink/30 hover:bg-wash",
    ghost: "border border-line bg-transparent text-ink hover:bg-wash",
    danger: "bg-ink text-white hover:bg-ink/90",
    success: "bg-accent text-white hover:bg-accent/90",
  };

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center rounded-xl px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return <span className="text-sm font-medium text-ink">{children}</span>;
}
