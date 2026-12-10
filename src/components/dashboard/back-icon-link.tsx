import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Renders the back icon link component. */
export function BackIconLink({
  href,
  label,
}: Readonly<{ href: string; label: string }>) {
  return (
    <Button
      asChild
      variant="outline"
      size="icon"
      className="size-7 shrink-0 rounded-md"
    >
      <Link href={href} aria-label={label} title={label}>
        <ArrowLeft aria-hidden="true" />
      </Link>
    </Button>
  );
}
