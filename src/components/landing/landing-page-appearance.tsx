"use client";

import Image from "next/image";
import { CloudinaryImageField } from "@/components/forms/cloudinary-image-field";
import type { CloudinaryMediaKind } from "@/components/forms/cloudinary-image-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenuPicker,
  DropdownMenuPickerContent,
  DropdownMenuPickerItem,
  DropdownMenuPickerTrigger,
  DropdownMenuPickerValue,
} from "@/components/ui/dropdown-menu";
import type {
  LandingFont,
  LandingPageData,
} from "@/lib/validations/landing-page";

const colors = [
  { name: "Indigo", value: "#4f46e5" },
  { name: "Emerald", value: "#047857" },
  { name: "Rose", value: "#be123c" },
  { name: "Amber", value: "#b45309" },
  { name: "Slate", value: "#475569" },
] as const;

const fonts: LandingFont[] = ["Geist", "Inter", "Serif", "Monospace"];

type Props = {
  page: LandingPageData;
  errors: Record<string, string>;
  onChange: (page: LandingPageData) => void;
  onUploadPending: (kind: CloudinaryMediaKind, pending: boolean) => void;
};

export function LandingPageAppearance({
  page,
  errors,
  onChange,
  onUploadPending,
}: Props) {
  const isPreset = colors.some((color) => color.value === page.theme.primary);

  function updateTheme(theme: Partial<LandingPageData["theme"]>) {
    onChange({ ...page, theme: { ...page.theme, ...theme } });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Page appearance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="landing-template">Template</Label>
            <DropdownMenuPicker
              value={page.template}
              onValueChange={(value) => {
                if (value === "classic" || value === "editorial") {
                  onChange({
                    ...page,
                    template: value,
                  });
                }
              }}
            >
              <DropdownMenuPickerTrigger
                id="landing-template"
                className="w-full"
              >
                <DropdownMenuPickerValue />
              </DropdownMenuPickerTrigger>
              <DropdownMenuPickerContent>
                <DropdownMenuPickerItem value="classic">
                  Classic
                </DropdownMenuPickerItem>
                <DropdownMenuPickerItem value="editorial">
                  Editorial
                </DropdownMenuPickerItem>
              </DropdownMenuPickerContent>
            </DropdownMenuPicker>
          </div>
          <div className="space-y-2">
            <Label htmlFor="landing-font">Font</Label>
            <DropdownMenuPicker
              value={page.theme.font}
              onValueChange={(value) => {
                const font = fonts.find((option) => option === value);
                if (font) updateTheme({ font });
              }}
            >
              <DropdownMenuPickerTrigger id="landing-font" className="w-full">
                <DropdownMenuPickerValue />
              </DropdownMenuPickerTrigger>
              <DropdownMenuPickerContent>
                {fonts.map((font) => (
                  <DropdownMenuPickerItem key={font} value={font}>
                    {font}
                  </DropdownMenuPickerItem>
                ))}
              </DropdownMenuPickerContent>
            </DropdownMenuPicker>
          </div>
          <div className="space-y-2">
            <Label htmlFor="landing-color-preset">Accent color</Label>
            <DropdownMenuPicker
              value={isPreset ? page.theme.primary : "custom"}
              onValueChange={(value) => {
                const color = colors.find((option) => option.value === value);
                if (color) updateTheme({ primary: color.value });
              }}
            >
              <DropdownMenuPickerTrigger
                id="landing-color-preset"
                className="w-full"
              >
                <DropdownMenuPickerValue />
              </DropdownMenuPickerTrigger>
              <DropdownMenuPickerContent>
                {colors.map((color) => (
                  <DropdownMenuPickerItem key={color.value} value={color.value}>
                    {color.name}
                  </DropdownMenuPickerItem>
                ))}
                <DropdownMenuPickerItem value="custom">
                  Custom color
                </DropdownMenuPickerItem>
              </DropdownMenuPickerContent>
            </DropdownMenuPicker>
          </div>
          <div className="space-y-2">
            <Label htmlFor="landing-custom-color">Custom accent</Label>
            <Input
              id="landing-custom-color"
              type="color"
              value={page.theme.primary}
              aria-invalid={Boolean(errors["theme.primary"])}
              aria-describedby="landing-custom-color-error"
              className="h-10 cursor-pointer p-1"
              onChange={(event) =>
                updateTheme({ primary: event.currentTarget.value })
              }
            />
            {errors["theme.primary"] && (
              <p
                id="landing-custom-color-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {errors["theme.primary"]}
              </p>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="landing-headline">Page headline</Label>
          <Input
            id="landing-headline"
            value={page.headline}
            maxLength={120}
            aria-invalid={Boolean(errors.headline)}
            aria-describedby="landing-headline-error"
            onChange={(event) =>
              onChange({ ...page, headline: event.currentTarget.value })
            }
          />
          {errors.headline && (
            <p
              id="landing-headline-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {errors.headline}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="landing-subheading">Page description</Label>
          <Textarea
            id="landing-subheading"
            value={page.subheading}
            maxLength={600}
            rows={3}
            aria-invalid={Boolean(errors.subheading)}
            aria-describedby="landing-subheading-error"
            onChange={(event) =>
              onChange({ ...page, subheading: event.currentTarget.value })
            }
          />
          {errors.subheading && (
            <p
              id="landing-subheading-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {errors.subheading}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="landing-hero-image-url">Banner image URL</Label>
          <Input
            id="landing-hero-image-url"
            type="url"
            value={page.heroImageUrl ?? ""}
            placeholder="https://example.com/banner.jpg"
            aria-invalid={Boolean(errors.heroImageUrl)}
            aria-describedby="landing-hero-image-url-error"
            onChange={(event) =>
              onChange({ ...page, heroImageUrl: event.currentTarget.value })
            }
          />
          {errors.heroImageUrl && (
            <p
              id="landing-hero-image-url-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {errors.heroImageUrl}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <CloudinaryImageField
            kind="banner"
            label="Or upload a custom banner"
            initialUrl=""
            fieldName={null}
            showPreview={false}
            onUploaded={(url) => onChange({ ...page, heroImageUrl: url })}
            onPendingChange={onUploadPending}
          />
          {page.heroImageUrl && (
            <div className="relative aspect-video overflow-hidden rounded-md border border-border">
              <Image
                src={page.heroImageUrl}
                alt="Landing page banner preview"
                fill
                unoptimized
                className="object-cover"
              />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
