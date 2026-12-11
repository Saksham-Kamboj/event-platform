import { cn } from "@/lib/utils";

/** Renders the skeleton component. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "animate-pulse rounded-md bg-foreground/10 motion-reduce:animate-none dark:bg-muted",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
