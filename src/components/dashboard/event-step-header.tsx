import type { ReactNode } from "react";

type Props = {
  backHref?: string;
  backLabel?: string;
  title: string;
  description: string;
  actions?: ReactNode;
};

/** Renders the shared header for event setup and management step pages. */
export function EventStepHeader({
  title,
  description,
  actions,
}: Readonly<Props>) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <h1 className="min-w-0 wrap-break-word text-xl font-bold tracking-tight sm:text-2xl">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
