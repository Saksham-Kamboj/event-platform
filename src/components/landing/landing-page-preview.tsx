"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LandingPageRenderer } from "@/components/landing/landing-page-renderer";
import type {
  LandingEventData,
  LandingPageData,
} from "@/lib/validations/landing-page";

type Props = {
  event: LandingEventData;
  landingPage: LandingPageData;
};

export function LandingPagePreview({ event, landingPage }: Props) {
  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>Live preview</CardTitle>
        <p className="text-sm text-muted-foreground">
          This preview uses the same page renderer as the public event page.
        </p>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        <div className="max-h-[80vh] overflow-y-auto rounded-lg border border-border">
          <LandingPageRenderer
            event={event}
            landingPage={landingPage}
            preview
            registrationPanel={
              <aside id="register" className="h-fit">
                <Card>
                  <CardHeader>
                    <CardTitle>Registration preview</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Attendees can register from this area.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <Button type="button" disabled className="w-full">
                      Register for free
                    </Button>
                  </CardContent>
                </Card>
              </aside>
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}
