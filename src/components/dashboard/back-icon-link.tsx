import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BackIconLink({ href, label }: { href: string; label: string }) {
  return (
    <Button
      asChild
      variant="outline"
      size="icon"
      className="size-8 shrink-0 rounded-md"
    >
      <Link href={href} aria-label={label} title={label}>
        <ArrowLeft aria-hidden="true" />
      </Link>
    </Button>
  );
}
