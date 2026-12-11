"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
};

/** Renders the landing page appearance component. */
export function LandingPageAppearance({
  page,
  errors,
  onChange,
}: Readonly<Props>) {
  /** Returns whether preset meets the required condition. */
  const isPreset = colors.some((color) => color.value === page.theme.primary);

  /** Updates the theme record using the supplied values. */
  function updateTheme(theme: Partial<LandingPageData["theme"]>) {
    onChange({ ...page, theme: { ...page.theme, ...theme } });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Page appearance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="landing-template" required>
              Template
            </Label>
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
            <Label htmlFor="landing-font" required>
              Font
            </Label>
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
            <Label htmlFor="landing-color-preset" required>
              Accent color
            </Label>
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
              aria-describedby={
                errors["theme.primary"]
                  ? "landing-custom-color-error"
                  : undefined
              }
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
      </CardContent>
    </Card>
  );
}
