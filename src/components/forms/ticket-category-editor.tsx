"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ticketCategoryInputSchema } from "@/lib/validations/ticket-category";
import { saveTicketCategory } from "@/server/actions/ticket-categories";
import { BackIconLink } from "@/components/dashboard/back-icon-link";

type TicketCategory = {
  id: string;
  name: string;
  description: string;
  quantity: number;
  soldCount: number;
  order: number;
};

type TicketCategoryDraft = Omit<TicketCategory, "quantity"> & {
  quantity: string;
};
type TicketField = "name" | "description" | "quantity";

type Props = {
  eventId: string;
  backHref: string;
  backLabel: string;
  categories: TicketCategory[];
  maxRegistrations: number | null;
  registrationCount: number;
};

const emptyCategory: Omit<TicketCategoryDraft, "id" | "soldCount" | "order"> = {
  name: "",
  description: "",
  quantity: "100",
};

function toDraft(category: TicketCategory): TicketCategoryDraft {
  return { ...category, quantity: String(category.quantity) };
}

export function TicketCategoryEditor({
  eventId,
  backHref,
  backLabel,
  categories: initialCategories,
  maxRegistrations,
  registrationCount,
}: Props) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories.map(toDraft));
  const [newCategory, setNewCategory] = useState(emptyCategory);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, Partial<Record<TicketField, string>>>
  >({});

  function clearFieldError(categoryId: string, field: TicketField) {
    setFieldErrors((current) => {
      const nextErrors = { ...current[categoryId] };
      delete nextErrors[field];
      return { ...current, [categoryId]: nextErrors };
    });
  }

  function updateCategory(id: string, key: TicketField, value: string) {
    setCategories((current) =>
      current.map((category) =>
        category.id === id ? { ...category, [key]: value } : category,
      ),
    );
    clearFieldError(id, key);
    setError("");
  }

  async function saveCategory(
    category: Omit<TicketCategoryDraft, "id" | "soldCount" | "order">,
    categoryId: string | null,
  ) {
    setError("");
    const parsed = ticketCategoryInputSchema.safeParse(category);
    if (!parsed.success) {
      const key = categoryId ?? "new";
      const nextErrors: Partial<Record<TicketField, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          (field === "name" ||
            field === "description" ||
            field === "quantity") &&
          !nextErrors[field]
        ) {
          nextErrors[field] = issue.message;
        }
      }
      setFieldErrors((current) => ({ ...current, [key]: nextErrors }));
      toast.error("Please review the highlighted ticket fields.");
      return;
    }

    const pendingKey = categoryId ?? "new";
    setFieldErrors((current) => {
      const nextErrors = { ...current };
      delete nextErrors[pendingKey];
      return nextErrors;
    });
    setPending(pendingKey);
    try {
      const result = await saveTicketCategory(eventId, categoryId, parsed.data);
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      if (categoryId) {
        setCategories((current) =>
          current.map((item) =>
            item.id === categoryId ? toDraft(result.data) : item,
          ),
        );
        toast.success("Ticket category saved");
      } else {
        setCategories((current) => [...current, toDraft(result.data)]);
        setNewCategory(emptyCategory);
        setAddDialogOpen(false);
        toast.success("Ticket category added");
      }
      router.refresh();
    } catch (saveError) {
      const message =
        saveError instanceof Error
          ? saveError.message
          : "Could not save the ticket category.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(null);
    }
  }

  const remainingEventSeats =
    maxRegistrations === null
      ? null
      : Math.max(0, maxRegistrations - registrationCount);

  return (
    <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <BackIconLink href={backHref} label={backLabel} />
            <h1 className="text-3xl font-bold">Ticket categories</h1>
          </div>
          <DialogTrigger asChild>
            <Button type="button" disabled={pending !== null}>
              Add ticket category
            </Button>
          </DialogTrigger>
        </div>
        <p className="text-muted-foreground">
          Create free ticket types and set how many seats are available in each.
        </p>
        <Card>
          <CardHeader>
            <CardTitle>Event-wide capacity</CardTitle>
            <CardDescription>
              {maxRegistrations === null
                ? `${registrationCount} registered · no event-wide limit`
                : `${registrationCount} of ${maxRegistrations} registrations · ${remainingEventSeats} event-wide spots remaining`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Each ticket category has its own quantity. The event-wide limit
              can stop registrations before a category sells out.
            </p>
          </CardContent>
        </Card>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add ticket category</DialogTitle>
            <DialogDescription>
              Create another free ticket type for this event.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="new-ticket-name">Category name</Label>
                <Input
                  id="new-ticket-name"
                  value={newCategory.name}
                  maxLength={80}
                  disabled={pending !== null}
                  aria-invalid={Boolean(fieldErrors.new?.name)}
                  aria-describedby={
                    fieldErrors.new?.name ? "new-ticket-name-error" : undefined
                  }
                  onChange={(event) => {
                    const name = event.currentTarget.value;
                    setNewCategory((current) => ({ ...current, name }));
                    clearFieldError("new", "name");
                    setError("");
                  }}
                  placeholder="Student pass"
                />
                {fieldErrors.new?.name && (
                  <p
                    id="new-ticket-name-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {fieldErrors.new.name}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-ticket-quantity">Ticket quantity</Label>
                <Input
                  id="new-ticket-quantity"
                  type="number"
                  min={1}
                  max={1_000_000}
                  step={1}
                  value={newCategory.quantity}
                  disabled={pending !== null}
                  aria-invalid={Boolean(fieldErrors.new?.quantity)}
                  aria-describedby={
                    fieldErrors.new?.quantity
                      ? "new-ticket-quantity-error"
                      : undefined
                  }
                  onChange={(event) => {
                    const quantity = event.currentTarget.value;
                    setNewCategory((current) => ({ ...current, quantity }));
                    clearFieldError("new", "quantity");
                    setError("");
                  }}
                />
                {fieldErrors.new?.quantity && (
                  <p
                    id="new-ticket-quantity-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {fieldErrors.new.quantity}
                  </p>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-ticket-description">Description</Label>
              <Textarea
                id="new-ticket-description"
                value={newCategory.description}
                maxLength={500}
                rows={3}
                disabled={pending !== null}
                aria-invalid={Boolean(fieldErrors.new?.description)}
                aria-describedby={
                  fieldErrors.new?.description
                    ? "new-ticket-description-error"
                    : undefined
                }
                onChange={(event) => {
                  const description = event.currentTarget.value;
                  setNewCategory((current) => ({ ...current, description }));
                  clearFieldError("new", "description");
                  setError("");
                }}
                placeholder="What does this ticket include?"
              />
              {fieldErrors.new?.description && (
                <p
                  id="new-ticket-description-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {fieldErrors.new.description}
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending !== null}
              onClick={() => setAddDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              loading={pending === "new"}
              disabled={pending !== null}
              onClick={() => saveCategory(newCategory, null)}
            >
              Add category
            </Button>
          </DialogFooter>
        </DialogContent>

        {categories.map((category) => {
          const quantity = Number(category.quantity);
          const remaining =
            Number.isFinite(quantity) && quantity >= category.soldCount
              ? quantity - category.soldCount
              : null;
          const id = `ticket-category-${category.id}`;
          const saving = pending === category.id;

          return (
            <Card key={category.id}>
              <CardHeader>
                <CardTitle>{category.name}</CardTitle>
                <CardDescription>
                  {category.soldCount} sold
                  {remaining === null ? "" : ` · ${remaining} remaining`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`${id}-name`}>Category name</Label>
                    <Input
                      id={`${id}-name`}
                      value={category.name}
                      maxLength={80}
                      disabled={pending !== null}
                      aria-invalid={Boolean(fieldErrors[category.id]?.name)}
                      aria-describedby={
                        fieldErrors[category.id]?.name
                          ? `${id}-name-error`
                          : undefined
                      }
                      onChange={(event) =>
                        updateCategory(
                          category.id,
                          "name",
                          event.currentTarget.value,
                        )
                      }
                    />
                    {fieldErrors[category.id]?.name && (
                      <p
                        id={`${id}-name-error`}
                        role="alert"
                        className="text-sm text-destructive"
                      >
                        {fieldErrors[category.id].name}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`${id}-quantity`}>Ticket quantity</Label>
                    <Input
                      id={`${id}-quantity`}
                      type="number"
                      min={Math.max(category.soldCount, 1)}
                      max={1_000_000}
                      step={1}
                      value={category.quantity}
                      disabled={pending !== null}
                      aria-invalid={Boolean(fieldErrors[category.id]?.quantity)}
                      aria-describedby={
                        fieldErrors[category.id]?.quantity
                          ? `${id}-quantity-error`
                          : undefined
                      }
                      onChange={(event) =>
                        updateCategory(
                          category.id,
                          "quantity",
                          event.currentTarget.value,
                        )
                      }
                    />
                    {fieldErrors[category.id]?.quantity && (
                      <p
                        id={`${id}-quantity-error`}
                        role="alert"
                        className="text-sm text-destructive"
                      >
                        {fieldErrors[category.id].quantity}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Cannot be lower than {category.soldCount} tickets already
                      sold.
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${id}-description`}>Description</Label>
                  <Textarea
                    id={`${id}-description`}
                    value={category.description}
                    maxLength={500}
                    rows={3}
                    disabled={pending !== null}
                    aria-invalid={Boolean(
                      fieldErrors[category.id]?.description,
                    )}
                    aria-describedby={
                      fieldErrors[category.id]?.description
                        ? `${id}-description-error`
                        : undefined
                    }
                    onChange={(event) =>
                      updateCategory(
                        category.id,
                        "description",
                        event.currentTarget.value,
                      )
                    }
                    placeholder="What does this ticket include?"
                  />
                  {fieldErrors[category.id]?.description && (
                    <p
                      id={`${id}-description-error`}
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {fieldErrors[category.id].description}
                    </p>
                  )}
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    loading={saving}
                    disabled={pending !== null}
                    onClick={() =>
                      saveCategory(
                        {
                          name: category.name,
                          description: category.description,
                          quantity: category.quantity,
                        },
                        category.id,
                      )
                    }
                  >
                    Save category
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </Dialog>
  );
}
