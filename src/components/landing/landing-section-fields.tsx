"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  LandingSection,
  LandingSectionItem,
} from "@/lib/validations/landing-page";

type Props = {
  section: LandingSection;
  index: number;
  errors: Record<string, string>;
  onChange: (section: LandingSection) => void;
};

function getItemLabels(type: LandingSection["type"]) {
  switch (type) {
    case "schedule":
      return { title: "Time or activity", description: "Details" };
    case "speakers":
      return { title: "Speaker name", description: "Role or biography" };
    case "sponsors":
      return { title: "Sponsor name", description: "Description" };
    default:
      return { title: "Question", description: "Answer" };
  }
}

export function LandingSectionFields({
  section,
  index,
  errors,
  onChange,
}: Props) {
  const dataPath = `sections.${index}.data`;
  const itemLabels = getItemLabels(section.type);
  const hasItems = ["schedule", "speakers", "sponsors", "faq"].includes(
    section.type,
  );

  function updateData(updates: Partial<LandingSection["data"]>) {
    onChange({ ...section, data: { ...section.data, ...updates } });
  }

  function updateItem(
    itemIndex: number,
    key: keyof LandingSectionItem,
    value: string,
  ) {
    const items = section.data.items.map((item, currentIndex) =>
      currentIndex === itemIndex ? { ...item, [key]: value } : item,
    );
    updateData({ items });
  }

  function addItem() {
    updateData({
      items: [
        ...section.data.items,
        { title: "", description: "", imageUrl: "", linkUrl: "" },
      ],
    });
  }

  function removeItem(itemIndex: number) {
    updateData({
      items: section.data.items.filter(
        (_, currentIndex) => currentIndex !== itemIndex,
      ),
    });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`section-${section.id}-title`}>Section heading</Label>
        <Input
          id={`section-${section.id}-title`}
          value={section.data.title}
          maxLength={120}
          aria-invalid={Boolean(errors[`${dataPath}.title`])}
          onChange={(event) => updateData({ title: event.currentTarget.value })}
        />
        {errors[`${dataPath}.title`] && (
          <p role="alert" className="text-sm text-destructive">
            {errors[`${dataPath}.title`]}
          </p>
        )}
      </div>

      {(section.type === "about" || section.type === "venue") && (
        <div className="space-y-2">
          <Label htmlFor={`section-${section.id}-content`}>Description</Label>
          <Textarea
            id={`section-${section.id}-content`}
            value={section.data.content}
            maxLength={5000}
            rows={4}
            aria-invalid={Boolean(errors[`${dataPath}.content`])}
            onChange={(event) =>
              updateData({ content: event.currentTarget.value })
            }
          />
          {errors[`${dataPath}.content`] && (
            <p role="alert" className="text-sm text-destructive">
              {errors[`${dataPath}.content`]}
            </p>
          )}
        </div>
      )}

      {(section.type === "about" || section.type === "venue") && (
        <div className="space-y-2">
          <Label htmlFor={`section-${section.id}-image`}>
            Section image URL
          </Label>
          <Input
            id={`section-${section.id}-image`}
            type="url"
            value={section.data.imageUrl ?? ""}
            placeholder="https://example.com/image.jpg"
            aria-invalid={Boolean(errors[`${dataPath}.imageUrl`])}
            onChange={(event) =>
              updateData({ imageUrl: event.currentTarget.value })
            }
          />
          {errors[`${dataPath}.imageUrl`] && (
            <p role="alert" className="text-sm text-destructive">
              {errors[`${dataPath}.imageUrl`]}
            </p>
          )}
        </div>
      )}

      {section.type === "venue" && (
        <div className="space-y-2">
          <Label htmlFor={`section-${section.id}-map`}>
            Map or directions URL
          </Label>
          <Input
            id={`section-${section.id}-map`}
            type="url"
            value={section.data.linkUrl ?? ""}
            placeholder="https://maps.example.com/..."
            aria-invalid={Boolean(errors[`${dataPath}.linkUrl`])}
            onChange={(event) =>
              updateData({ linkUrl: event.currentTarget.value })
            }
          />
          {errors[`${dataPath}.linkUrl`] && (
            <p role="alert" className="text-sm text-destructive">
              {errors[`${dataPath}.linkUrl`]}
            </p>
          )}
        </div>
      )}

      {section.type === "contact" && (
        <>
          <div className="space-y-2">
            <Label htmlFor={`section-${section.id}-content`}>Message</Label>
            <Textarea
              id={`section-${section.id}-content`}
              value={section.data.content}
              maxLength={5000}
              rows={3}
              aria-invalid={Boolean(errors[`${dataPath}.content`])}
              onChange={(event) =>
                updateData({ content: event.currentTarget.value })
              }
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`section-${section.id}-email`}>
                Contact email
              </Label>
              <Input
                id={`section-${section.id}-email`}
                type="email"
                value={section.data.email ?? ""}
                aria-invalid={Boolean(errors[`${dataPath}.email`])}
                onChange={(event) =>
                  updateData({ email: event.currentTarget.value })
                }
              />
              {errors[`${dataPath}.email`] && (
                <p role="alert" className="text-sm text-destructive">
                  {errors[`${dataPath}.email`]}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor={`section-${section.id}-phone`}>
                Contact phone
              </Label>
              <Input
                id={`section-${section.id}-phone`}
                type="tel"
                value={section.data.phone}
                onChange={(event) =>
                  updateData({ phone: event.currentTarget.value })
                }
              />
            </div>
          </div>
        </>
      )}

      {hasItems && (
        <div className="space-y-3">
          {section.data.items.map((item, itemIndex) => {
            const itemPath = `${dataPath}.items.${itemIndex}`;
            return (
              <div
                key={`${section.id}-item-${itemIndex}`}
                className="space-y-3 rounded-lg border border-border p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">
                    {itemLabels.title} {itemIndex + 1}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => removeItem(itemIndex)}
                    aria-label={`Remove ${itemLabels.title.toLowerCase()} ${itemIndex + 1}`}
                  >
                    Remove
                  </Button>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${section.id}-${itemIndex}-title`}>
                    {itemLabels.title}
                  </Label>
                  <Input
                    id={`${section.id}-${itemIndex}-title`}
                    value={item.title}
                    maxLength={120}
                    aria-invalid={Boolean(errors[`${itemPath}.title`])}
                    onChange={(event) =>
                      updateItem(itemIndex, "title", event.currentTarget.value)
                    }
                  />
                  {errors[`${itemPath}.title`] && (
                    <p role="alert" className="text-sm text-destructive">
                      {errors[`${itemPath}.title`]}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${section.id}-${itemIndex}-description`}>
                    {itemLabels.description}
                  </Label>
                  <Textarea
                    id={`${section.id}-${itemIndex}-description`}
                    value={item.description}
                    maxLength={2000}
                    rows={2}
                    onChange={(event) =>
                      updateItem(
                        itemIndex,
                        "description",
                        event.currentTarget.value,
                      )
                    }
                  />
                </div>
                {(section.type === "speakers" ||
                  section.type === "sponsors") && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor={`${section.id}-${itemIndex}-image`}>
                        Image or logo URL
                      </Label>
                      <Input
                        id={`${section.id}-${itemIndex}-image`}
                        type="url"
                        value={item.imageUrl ?? ""}
                        aria-invalid={Boolean(errors[`${itemPath}.imageUrl`])}
                        onChange={(event) =>
                          updateItem(
                            itemIndex,
                            "imageUrl",
                            event.currentTarget.value,
                          )
                        }
                      />
                      {errors[`${itemPath}.imageUrl`] && (
                        <p role="alert" className="text-sm text-destructive">
                          {errors[`${itemPath}.imageUrl`]}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`${section.id}-${itemIndex}-link`}>
                        Website URL
                      </Label>
                      <Input
                        id={`${section.id}-${itemIndex}-link`}
                        type="url"
                        value={item.linkUrl ?? ""}
                        aria-invalid={Boolean(errors[`${itemPath}.linkUrl`])}
                        onChange={(event) =>
                          updateItem(
                            itemIndex,
                            "linkUrl",
                            event.currentTarget.value,
                          )
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            );
          })}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={section.data.items.length >= 20}
            onClick={addItem}
          >
            Add {itemLabels.title.toLowerCase()}
          </Button>
        </div>
      )}
    </div>
  );
}
