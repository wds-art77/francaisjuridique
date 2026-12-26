import type { ReactNode } from "react";

export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-5xl px-5 py-10 sm:py-14">{children}</div>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={"rounded-md border border-rule bg-white p-5 sm:p-6 " + className}>{children}</div>
  );
}

export function DemoTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded border border-navy px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-navy">
      {children}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-muted">{children}</p>;
}
