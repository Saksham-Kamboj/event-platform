"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Globe2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Props = {
  eventName: string;
  publicPath: string;
  fullUrl: string;
  isPublic: boolean;
  isDraft: boolean;
};

/** Renders the share event link card component. */
export function ShareEventLinkCard({
  eventName,
  publicPath,
  fullUrl,
  isPublic,
  isDraft,
}: Readonly<Props>) {
  const [copied, setCopied] = useState(false);

  /** Returns the resolved url value or record to its caller. */
  function getResolvedUrl() {
    if (/^https?:\/\//i.test(fullUrl)) return fullUrl;
    if (typeof window !== "undefined") {
      return new URL(publicPath, window.location.origin).toString();
    }
    return fullUrl;
  }

  /** Copies the public event URL and notifies the user of the result. */
  async function copyUrl() {
    const url = getResolvedUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Public event URL copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy URL");
    }
  }

  /** Opens the browser's native sharing flow for the public event URL. */
  async function shareUrl() {
    const url = getResolvedUrl();
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: eventName,
          text: `Register for ${eventName}`,
          url,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    await copyUrl();
  }

  let description =
    "This cancelled event link is no longer open to the public.";
  if (isPublic) {
    description =
      "Share this link with attendees so they can view the event and register.";
  } else if (isDraft) {
    description =
      "Publish this event to activate its public registration link.";
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Globe2 aria-hidden="true" className="size-4 text-primary" />
          <CardTitle>Public event link</CardTitle>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            aria-label="Full public event URL"
            value={fullUrl}
            readOnly
            placeholder="https://…"
            className="min-w-0 flex-1 font-mono text-xs"
            onFocus={(event) => event.currentTarget.select()}
          />
          <div className="flex shrink-0 flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={copyUrl}>
              {copied ? (
                <Check aria-hidden="true" />
              ) : (
                <Copy aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy link"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!isPublic}
              onClick={shareUrl}
            >
              <Share2 aria-hidden="true" />
              Share
            </Button>
            {isPublic ? (
              <Button asChild size="sm">
                <Link href={publicPath} target="_blank" rel="noreferrer">
                  Open page
                  <ExternalLink aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <Button type="button" size="sm" disabled>
                Open page
                <ExternalLink aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
