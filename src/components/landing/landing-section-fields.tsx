"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CloudinaryImageField } from "@/components/forms/cloudinary-image-field";
import type { CloudinaryMediaKind } from "@/components/forms/cloudinary-image-field";
import type {
  LandingSection,
  LandingSectionItem,
} from "@/lib/validations/landing-page";

type Props = {
  eventMode: "ONLINE" | "OFFLINE";
  section: LandingSection;
  index: number;
  errors: Record<string, string>;
  onChange: (section: LandingSection) => void;
  onUploadPending: (kind: CloudinaryMediaKind, pending: boolean) => void;
};

/** Builds a stable input identifier from a validation field path. */
function getErrorId(path: string) {
  return `landing-error-${path.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

/** Returns the item labels value or record to its caller. */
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

/** Renders the landing section fields component. */
export function LandingSectionFields({
  eventMode,
  section,
  index,
  errors,
  onChange,
  onUploadPending,
}: Readonly<Props>) {
  const dataPath = `sections.${index}.data`;
  const titleErrorId = getErrorId(`${dataPath}.title`);
  const contentErrorId = getErrorId(`${dataPath}.content`);
  const linkErrorId = getErrorId(`${dataPath}.linkUrl`);
  const organizerErrorId = getErrorId(`${dataPath}.organizerName`);
  const emailErrorId = getErrorId(`${dataPath}.email`);
  const phoneErrorId = getErrorId(`${dataPath}.phone`);
  const itemLabels = getItemLabels(section.type);
  const hasItems = ["schedule", "speakers", "sponsors", "faq"].includes(
    section.type,
  );

  /** Updates the data record using the supplied values. */
  function updateData(updates: Partial<LandingSection["data"]>) {
    onChange({ ...section, data: { ...section.data, ...updates } });
  }

  /** Updates the item record using the supplied values. */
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

  /** Adds a blank item to the current repeatable section field. */
  function addItem() {
    updateData({
      items: [
        ...section.data.items,
        { title: "", description: "", imageUrl: "", linkUrl: "" },
      ],
    });
  }

  /** Removes the item item from the current collection. */
  function removeItem(itemIndex: number) {
    updateData({
      items: section.data.items.filter(
        (_, currentIndex) => currentIndex !== itemIndex,
      ),
    });
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor={`section-${section.id}-title`} required>
          Section heading
        </Label>
        <Input
          id={`section-${section.id}-title`}
          value={section.data.title}
          required
          maxLength={120}
          placeholder="Section heading"
          aria-invalid={Boolean(errors[`${dataPath}.title`])}
          aria-describedby={
            errors[`${dataPath}.title`] ? titleErrorId : undefined
          }
          onChange={(event) => updateData({ title: event.currentTarget.value })}
        />
        {errors[`${dataPath}.title`] && (
          <p
            id={titleErrorId}
            role="alert"
            className="text-sm text-destructive"
          >
            {errors[`${dataPath}.title`]}
          </p>
        )}
      </div>

      {(section.type === "about" || section.type === "venue") && (
        <div className="space-y-2">
          <Label
            htmlFor={`section-${section.id}-content`}
            required={section.type === "venue" && eventMode === "OFFLINE"}
          >
            Description
            {section.type === "venue" && (
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                (required for in-person events)
              </span>
            )}
          </Label>
          <Textarea
            id={`section-${section.id}-content`}
            value={section.data.content}
            required={section.type === "venue" && eventMode === "OFFLINE"}
            maxLength={5000}
            rows={4}
            placeholder={
              section.type === "venue"
                ? "Venue address and arrival details"
                : "Describe this section"
            }
            aria-invalid={Boolean(errors[`${dataPath}.content`])}
            aria-describedby={
              errors[`${dataPath}.content`] ? contentErrorId : undefined
            }
            onChange={(event) =>
              updateData({ content: event.currentTarget.value })
            }
          />
          {errors[`${dataPath}.content`] && (
            <p
              id={contentErrorId}
              role="alert"
              className="text-sm text-destructive"
            >
              {errors[`${dataPath}.content`]}
            </p>
          )}
        </div>
      )}

      {(section.type === "about" || section.type === "venue") && (
        <CloudinaryImageField
          kind="section"
          id={`section-${section.id}-image`}
          label="Section image"
          initialUrl={section.data.imageUrl ?? ""}
          fieldName={null}
          fieldError={errors[`${dataPath}.imageUrl`]}
          onUploaded={(imageUrl) => updateData({ imageUrl })}
          onPendingChange={onUploadPending}
        />
      )}

      {section.type === "venue" && (
        <div className="space-y-2">
          <Label
            htmlFor={`section-${section.id}-map`}
            required={eventMode === "OFFLINE"}
          >
            Map or directions URL
            {eventMode === "OFFLINE" && (
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                (required for in-person events)
              </span>
            )}
          </Label>
          <Input
            id={`section-${section.id}-map`}
            type="url"
            value={section.data.linkUrl ?? ""}
            required={eventMode === "OFFLINE"}
            placeholder="https://maps.google.com/..."
            aria-invalid={Boolean(errors[`${dataPath}.linkUrl`])}
            aria-describedby={
              errors[`${dataPath}.linkUrl`] ? linkErrorId : undefined
            }
            onChange={(event) =>
              updateData({ linkUrl: event.currentTarget.value })
            }
          />
          {errors[`${dataPath}.linkUrl`] && (
            <p
              id={linkErrorId}
              role="alert"
              className="text-sm text-destructive"
            >
              {errors[`${dataPath}.linkUrl`]}
            </p>
          )}
        </div>
      )}

      {section.type === "contact" && (
        <>
          <div className="space-y-2">
            <Label htmlFor={`section-${section.id}-organizer`} required>
              Organizer name
            </Label>
            <Input
              id={`section-${section.id}-organizer`}
              value={section.data.organizerName ?? ""}
              required
              maxLength={120}
              placeholder="Your name or team"
              aria-invalid={Boolean(errors[`${dataPath}.organizerName`])}
              aria-describedby={
                errors[`${dataPath}.organizerName`]
                  ? organizerErrorId
                  : undefined
              }
              onChange={(event) =>
                updateData({ organizerName: event.currentTarget.value })
              }
            />
            {errors[`${dataPath}.organizerName`] && (
              <p
                id={organizerErrorId}
                role="alert"
                className="text-sm text-destructive"
              >
                {errors[`${dataPath}.organizerName`]}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor={`section-${section.id}-content`}>Message</Label>
            <Textarea
              id={`section-${section.id}-content`}
              value={section.data.content}
              maxLength={5000}
              rows={3}
              placeholder="Optional message for attendees"
              aria-invalid={Boolean(errors[`${dataPath}.content`])}
              aria-describedby={
                errors[`${dataPath}.content`] ? contentErrorId : undefined
              }
              onChange={(event) =>
                updateData({ content: event.currentTarget.value })
              }
            />
            {errors[`${dataPath}.content`] && (
              <p
                id={contentErrorId}
                role="alert"
                className="text-sm text-destructive"
              >
                {errors[`${dataPath}.content`]}
              </p>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`section-${section.id}-email`} required>
                Contact email{" "}
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  (or phone required)
                </span>
              </Label>
              <Input
                id={`section-${section.id}-email`}
                type="email"
                value={section.data.email ?? ""}
                placeholder="events@company.com"
                aria-invalid={Boolean(errors[`${dataPath}.email`])}
                aria-describedby={
                  errors[`${dataPath}.email`] ? emailErrorId : undefined
                }
                onChange={(event) =>
                  updateData({ email: event.currentTarget.value })
                }
              />
              {errors[`${dataPath}.email`] && (
                <p
                  id={emailErrorId}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {errors[`${dataPath}.email`]}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor={`section-${section.id}-phone`} required>
                Contact phone
              </Label>
              <Input
                id={`section-${section.id}-phone`}
                type="tel"
                value={section.data.phone}
                placeholder="+91 98765 43210"
                aria-invalid={Boolean(errors[`${dataPath}.phone`])}
                aria-describedby={
                  errors[`${dataPath}.phone`] ? phoneErrorId : undefined
                }
                onChange={(event) =>
                  updateData({ phone: event.currentTarget.value })
                }
              />
              {errors[`${dataPath}.phone`] && (
                <p
                  id={phoneErrorId}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {errors[`${dataPath}.phone`]}
                </p>
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            At least one of contact email or contact phone is required before
            publishing.
          </p>
        </>
      )}

      {hasItems && (
        <div className="space-y-3">
          {section.data.items.map((item, itemIndex) => {
            const itemPath = `${dataPath}.items.${itemIndex}`;
            return (
              <div
                key={`${section.id}-item-${itemIndex}`}
                className="space-y-3 rounded-md border border-border p-3"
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
                  <Label htmlFor={`${section.id}-${itemIndex}-title`} required>
                    {itemLabels.title}
                  </Label>
                  <Input
                    id={`${section.id}-${itemIndex}-title`}
                    value={item.title}
                    required
                    maxLength={120}
                    placeholder={itemLabels.title}
                    aria-invalid={Boolean(errors[`${itemPath}.title`])}
                    aria-describedby={
                      errors[`${itemPath}.title`]
                        ? getErrorId(`${itemPath}.title`)
                        : undefined
                    }
                    onChange={(event) =>
                      updateItem(itemIndex, "title", event.currentTarget.value)
                    }
                  />
                  {errors[`${itemPath}.title`] && (
                    <p
                      id={getErrorId(`${itemPath}.title`)}
                      role="alert"
                      className="text-sm text-destructive"
                    >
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
                    placeholder={itemLabels.description}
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
                      <CloudinaryImageField
                        kind="section"
                        id={`${section.id}-${itemIndex}-image`}
                        label={
                          section.type === "speakers"
                            ? "Speaker image"
                            : "Sponsor logo"
                        }
                        initialUrl={item.imageUrl ?? ""}
                        fieldName={null}
                        fieldError={errors[`${itemPath}.imageUrl`]}
                        onUploaded={(imageUrl) =>
                          updateItem(itemIndex, "imageUrl", imageUrl)
                        }
                        onPendingChange={onUploadPending}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`${section.id}-${itemIndex}-link`}>
                        Website URL
                      </Label>
                      <Input
                        id={`${section.id}-${itemIndex}-link`}
                        type="url"
                        value={item.linkUrl ?? ""}
                        placeholder="https://example.com"
                        aria-invalid={Boolean(errors[`${itemPath}.linkUrl`])}
                        aria-describedby={
                          errors[`${itemPath}.linkUrl`]
                            ? getErrorId(`${itemPath}.linkUrl`)
                            : undefined
                        }
                        onChange={(event) =>
                          updateItem(
                            itemIndex,
                            "linkUrl",
                            event.currentTarget.value,
                          )
                        }
                      />
                      {errors[`${itemPath}.linkUrl`] && (
                        <p
                          id={getErrorId(`${itemPath}.linkUrl`)}
                          role="alert"
                          className="text-sm text-destructive"
                        >
                          {errors[`${itemPath}.linkUrl`]}
                        </p>
                      )}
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
