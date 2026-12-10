import type { ReactNode } from "react";
import { BackIconLink } from "@/components/dashboard/back-icon-link";

type Props = {
  backHref: string;
  backLabel: string;
  title: string;
  description: string;
  actions?: ReactNode;
};

/** Renders the shared header for event setup and management step pages. */
export function EventStepHeader({
  backHref,
  backLabel,
  title,
  description,
  actions,
}: Readonly<Props>) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <div className="flex min-w-0 items-center gap-2">
          <BackIconLink href={backHref} label={backLabel} />
          <h1 className="min-w-0 wrap-break-word text-2xl font-bold">
            {title}
          </h1>
        </div>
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
