"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useEventSetupProgress } from "@/components/dashboard/event-setup-progress-provider";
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
import { Badge } from "@/components/ui/badge";
import { ticketCategoryInputSchema } from "@/lib/validations/ticket-category";
import { collectFieldErrors } from "@/lib/validations/errors";
import {
  deleteTicketCategory,
  saveTicketCategory,
  setTicketCategoryActive,
} from "@/server/actions/ticket-categories";
import { validateTicketCapacityLimit } from "@/server/services/ticket-category-lifecycle";
import { EventStepHeader } from "@/components/dashboard/event-step-header";
import { EventSetupFooter } from "@/components/forms/event-setup-flow";

type TicketCategory = {
  id: string;
  name: string;
  description: string;
  quantity: number;
  soldCount: number;
  isActive: boolean;
  order: number;
};

type TicketCategoryDraft = Omit<TicketCategory, "quantity"> & {
  quantity: string;
};
type TicketField = "name" | "description" | "quantity";
type ConfirmAction =
  | { type: "delete"; category: TicketCategoryDraft }
  | { type: "archive"; category: TicketCategoryDraft };

type Props = {
  eventId: string;
  backHref: string;
  backLabel: string;
  categories: TicketCategory[];
  maxRegistrations: number | null;
  registrationCount: number;
};

const emptyCategory: Omit<
  TicketCategoryDraft,
  "id" | "soldCount" | "isActive" | "order"
> = {
  name: "",
  description: "",
  quantity: "100",
};

/** Converts the numeric category quantity to the editable string input value. */
function toDraft(category: TicketCategory): TicketCategoryDraft {
  return { ...category, quantity: String(category.quantity) };
}

function getPositiveQuantity(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function validateCategoriesForSave(
  categories: TicketCategoryDraft[],
  maxRegistrations: number | null,
) {
  const nextErrors: Record<string, Record<string, string>> = {};
  const parsedEntries: Array<{
    id: string;
    data: ReturnType<typeof ticketCategoryInputSchema.parse>;
  }> = [];

  const capacityCategories = categories.map((item) => ({
    id: item.id,
    quantity: Number.isFinite(Number(item.quantity))
      ? Number(item.quantity)
      : 0,
    isActive: item.isActive,
  }));

  for (const category of categories) {
    const parsed = ticketCategoryInputSchema.safeParse({
      name: category.name,
      description: category.description,
      quantity: category.quantity,
    });
    if (!parsed.success) {
      nextErrors[category.id] = collectFieldErrors(parsed.error.issues);
      continue;
    }
    if (parsed.data.quantity < category.soldCount) {
      nextErrors[category.id] = {
        quantity: `Quantity cannot be lower than ${category.soldCount} tickets already sold`,
      };
      continue;
    }
    const capacityCheck = validateTicketCapacityLimit({
      maxRegistrations,
      categories: capacityCategories,
      categoryId: category.id,
      quantity: parsed.data.quantity,
      isActive: category.isActive,
    });
    if (!capacityCheck.ok) {
      nextErrors[category.id] = { quantity: capacityCheck.error };
      continue;
    }
    parsedEntries.push({ id: category.id, data: parsed.data });
  }

  return { nextErrors, parsedEntries };
}

function formatCapacitySummary({
  maxRegistrations,
  registrationCount,
  activeTicketCapacity,
  activeCategoriesCount,
  remainingUnallocatedCapacity,
}: {
  maxRegistrations: number | null;
  registrationCount: number;
  activeTicketCapacity: number;
  activeCategoriesCount: number;
  remainingUnallocatedCapacity: number | null;
}) {
  if (maxRegistrations === null) {
    const categoryLabel =
      activeCategoriesCount === 1 ? "category" : "categories";
    return `${registrationCount} registered · ${activeTicketCapacity} allocated across ${activeCategoriesCount} active ticket ${categoryLabel} · no event-wide limit set`;
  }
  return `${registrationCount} of ${maxRegistrations} registered · ${activeTicketCapacity} of ${maxRegistrations} allocated across active categories · ${remainingUnallocatedCapacity} remaining to allocate`;
}

/** Renders and manages ticket categories, including edits and status confirmations. */
export function TicketCategoryEditor({
  eventId,
  backHref,
  backLabel,
  categories: initialCategories,
  maxRegistrations,
  registrationCount,
}: Readonly<Props>) {
  const setupProgress = useEventSetupProgress();
  const [categories, setCategories] = useState(initialCategories.map(toDraft));
  const [newCategory, setNewCategory] = useState(emptyCategory);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
    null,
  );
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, Partial<Record<TicketField, string>>>
  >({});

  /** Clears one field's validation message after that value changes. */
  function clearFieldError(categoryId: string, field: TicketField) {
    setFieldErrors((current) => {
      const nextErrors = { ...current[categoryId] };
      delete nextErrors[field];
      return { ...current, [categoryId]: nextErrors };
    });
  }

  /** Updates a category draft and clears its stale field and form errors. */
  function updateCategory(id: string, key: TicketField, value: string) {
    setCategories((current) =>
      current.map((category) =>
        category.id === id ? { ...category, [key]: value } : category,
      ),
    );
    clearFieldError(id, key);
    setError("");
  }

  /** Validates and persists a category, then updates the matching local draft. */
  async function saveCategory(
    category: Omit<
      TicketCategoryDraft,
      "id" | "soldCount" | "isActive" | "order"
    >,
    categoryId: string | null,
  ) {
    setError("");
    const key = categoryId ?? "new";
    const parsed = ticketCategoryInputSchema.safeParse(category);
    if (!parsed.success) {
      setFieldErrors((current) => ({
        ...current,
        [key]: collectFieldErrors(parsed.error.issues),
      }));
      toast.error("Please review the highlighted ticket fields.");
      return;
    }

    const existingDraft = categoryId
      ? categories.find((item) => item.id === categoryId)
      : undefined;
    if (existingDraft && parsed.data.quantity < existingDraft.soldCount) {
      const message = `Quantity cannot be lower than ${existingDraft.soldCount} tickets already sold`;
      setFieldErrors((current) => ({
        ...current,
        [key]: { quantity: message },
      }));
      toast.error("Please review the highlighted ticket fields.");
      return;
    }

    const capacityCheck = validateTicketCapacityLimit({
      maxRegistrations,
      categories: categories.map((item) => ({
        id: item.id,
        quantity: Number.isFinite(Number(item.quantity))
          ? Number(item.quantity)
          : 0,
        isActive: item.isActive,
      })),
      categoryId: categoryId ?? undefined,
      quantity: parsed.data.quantity,
      isActive: existingDraft ? existingDraft.isActive : true,
    });
    if (!capacityCheck.ok) {
      setFieldErrors((current) => ({
        ...current,
        [key]: { quantity: capacityCheck.error },
      }));
      toast.error(capacityCheck.error);
      return;
    }

    const pendingKey = key;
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
        if ("fieldErrors" in result && result.fieldErrors) {
          setFieldErrors((current) => ({
            ...current,
            [pendingKey]: result.fieldErrors ?? {},
          }));
        }
        toast.error(result.error);
        return;
      }

      setupProgress?.completeStep("tickets");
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

  /** Validates and saves all existing ticket categories together. */
  async function saveAllCategories() {
    setError("");
    const { nextErrors, parsedEntries } = validateCategoriesForSave(
      categories,
      maxRegistrations,
    );

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      toast.error("Please review the highlighted ticket fields.");
      return;
    }

    setFieldErrors({});
    setPending("all");
    try {
      const updatedMap = new Map<string, TicketCategoryDraft>();
      for (const entry of parsedEntries) {
        const result = await saveTicketCategory(eventId, entry.id, entry.data);
        if (!result.ok) {
          setError(result.error);
          if ("fieldErrors" in result && result.fieldErrors) {
            setFieldErrors((current) => ({
              ...current,
              [entry.id]: result.fieldErrors ?? {},
            }));
          }
          toast.error(result.error);
          return;
        }
        updatedMap.set(entry.id, toDraft(result.data));
      }

      setupProgress?.completeStep("tickets");
      setCategories((current) =>
        current.map((item) => updatedMap.get(item.id) ?? item),
      );
      toast.success("Tickets saved");
    } catch (saveError) {
      const message =
        saveError instanceof Error
          ? saveError.message
          : "Could not save ticket categories.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(null);
    }
  }

  /** Deletes an empty category and removes it from the editor after success. */
  async function handleDeleteCategory(categoryId: string) {
    setError("");
    setPending(`delete:${categoryId}`);
    try {
      const result = await deleteTicketCategory(eventId, categoryId);
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      setupProgress?.completeStep("tickets");
      setCategories((current) =>
        current.filter((item) => item.id !== categoryId),
      );
      setConfirmAction(null);
      toast.success("Ticket category deleted");
    } catch (deleteError) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete the ticket category.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(null);
    }
  }

  /** Archives or restores a category and synchronizes the returned server state. */
  async function handleSetCategoryActive(
    categoryId: string,
    isActive: boolean,
  ) {
    setError("");
    setPending(`${isActive ? "restore" : "archive"}:${categoryId}`);
    try {
      const result = await setTicketCategoryActive(eventId, categoryId, {
        isActive,
      });
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      setupProgress?.completeStep("tickets");
      setCategories((current) =>
        current.map((item) =>
          item.id === categoryId ? toDraft(result.data) : item,
        ),
      );
      setConfirmAction(null);
      toast.success(
        isActive ? "Ticket category restored" : "Ticket category archived",
      );
    } catch (statusError) {
      const message =
        statusError instanceof Error
          ? statusError.message
          : "Could not update the ticket category.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(null);
    }
  }

  const activeCategories = categories.filter((category) => category.isActive);
  const activeCategoriesCount = activeCategories.length;
  const activeTicketCapacity = activeCategories.reduce((sum, category) => {
    const qty = Number(category.quantity);
    return Number.isFinite(qty) && qty > 0 ? sum + qty : sum;
  }, 0);
  const remainingUnallocatedCapacity =
    maxRegistrations === null
      ? null
      : Math.max(0, maxRegistrations - activeTicketCapacity);

  let confirmationTitle = "";
  if (confirmAction) {
    const actionName = confirmAction.type === "delete" ? "Delete" : "Archive";
    confirmationTitle = `${actionName} “${confirmAction.category.name}”?`;
  }

  return (
    <Dialog
      open={addDialogOpen}
      onOpenChange={(open) => {
        setAddDialogOpen(open);
        if (!open) {
          setFieldErrors((current) => {
            const next = { ...current };
            delete next.new;
            return next;
          });
        }
      }}
    >
      <div className="space-y-4">
        <EventStepHeader
          backHref={backHref}
          backLabel={backLabel}
          title="Ticket categories"
          description="Create free ticket types and set how many seats are available in each."
          actions={
            <DialogTrigger asChild>
              <Button type="button" disabled={pending !== null}>
                Add ticket category
              </Button>
            </DialogTrigger>
          }
        />
        <Card>
          <CardHeader>
            <CardTitle>Event-wide capacity</CardTitle>
            <CardDescription>
              {formatCapacitySummary({
                maxRegistrations,
                registrationCount,
                activeTicketCapacity,
                activeCategoriesCount,
                remainingUnallocatedCapacity,
              })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Total active ticket capacity cannot exceed the event-wide maximum
              registrations, and every event must keep at least one active
              ticket category.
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
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="new-ticket-name" required>
                  Category name
                </Label>
                <Input
                  id="new-ticket-name"
                  value={newCategory.name}
                  required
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
                <Label htmlFor="new-ticket-quantity" required>
                  Ticket quantity
                </Label>
                <Input
                  id="new-ticket-quantity"
                  type="number"
                  required
                  min={1}
                  max={1_000_000}
                  step={1}
                  value={newCategory.quantity}
                  disabled={pending !== null}
                  placeholder="e.g. 100"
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
                {remainingUnallocatedCapacity !== null && (
                  <p className="text-xs text-muted-foreground">
                    {remainingUnallocatedCapacity} event-wide capacity remaining
                    to allocate.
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
          const isLastActive = category.isActive && activeCategoriesCount <= 1;
          const otherActiveCapacity = activeCategories.reduce(
            (sum, item) =>
              item.id === category.id
                ? sum
                : sum + getPositiveQuantity(item.quantity),
            0,
          );
          const maxAllowedForCategory =
            maxRegistrations === null
              ? null
              : Math.max(0, maxRegistrations - otherActiveCapacity);
          const restoreExceedsCapacity =
            !category.isActive &&
            maxRegistrations !== null &&
            activeTicketCapacity + (Number.isFinite(quantity) ? quantity : 0) >
              maxRegistrations;

          return (
            <Card key={category.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    <span>{category.name}</span>
                    <Badge
                      variant={category.isActive ? "success" : "secondary"}
                    >
                      {category.isActive ? "Active" : "Archived"}
                    </Badge>
                  </CardTitle>
                </div>
                <CardDescription>
                  {category.soldCount} sold
                  {remaining === null ? "" : ` · ${remaining} remaining`}
                  {!category.isActive ? " · Hidden from new registrations" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {!category.isActive && (
                  <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                    This category is archived. New attendees cannot select it,
                    while existing registrations keep this category name.
                  </p>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`${id}-name`} required>
                      Category name
                    </Label>
                    <Input
                      id={`${id}-name`}
                      value={category.name}
                      required
                      maxLength={80}
                      disabled={pending !== null}
                      placeholder="Student pass"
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
                    <Label htmlFor={`${id}-quantity`} required>
                      Ticket quantity
                    </Label>
                    <Input
                      id={`${id}-quantity`}
                      type="number"
                      required
                      min={Math.max(category.soldCount, 1)}
                      max={1_000_000}
                      step={1}
                      value={category.quantity}
                      disabled={pending !== null}
                      placeholder="e.g. 100"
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
                    {category.isActive && maxAllowedForCategory !== null && (
                      <p className="text-xs text-muted-foreground">
                        Up to {maxAllowedForCategory} allowed within the{" "}
                        {maxRegistrations} event-wide limit
                        {category.soldCount > 0
                          ? ` (${category.soldCount} already sold)`
                          : ""}
                        .
                      </p>
                    )}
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-1">
                    {category.isActive && category.soldCount === 0 && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={pending !== null || isLastActive}
                        onClick={() =>
                          setConfirmAction({ type: "delete", category })
                        }
                      >
                        Delete category
                      </Button>
                    )}
                    {category.isActive && category.soldCount > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pending !== null || isLastActive}
                        onClick={() =>
                          setConfirmAction({ type: "archive", category })
                        }
                      >
                        Archive category
                      </Button>
                    )}
                    {!category.isActive && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        loading={pending === `restore:${category.id}`}
                        disabled={pending !== null || restoreExceedsCapacity}
                        onClick={() =>
                          handleSetCategoryActive(category.id, true)
                        }
                      >
                        Restore category
                      </Button>
                    )}
                    {isLastActive && (
                      <p className="text-xs text-muted-foreground">
                        At least one active category is required. Add or restore
                        another category first.
                      </p>
                    )}
                    {restoreExceedsCapacity && (
                      <p className="text-xs text-muted-foreground">
                        Cannot restore: restoring {category.quantity} spots
                        would exceed the {maxRegistrations} event-wide limit.
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        <Dialog
          open={confirmAction !== null}
          onOpenChange={(open) => {
            if (!open && pending === null) setConfirmAction(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{confirmationTitle}</DialogTitle>
              <DialogDescription>
                {confirmAction?.type === "delete"
                  ? "This ticket category has no registrations and will be permanently removed."
                  : "Existing registrations will keep this category name in participant lists and exports, but new attendees will not be able to select it."}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={pending !== null}
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </Button>
              {confirmAction?.type === "delete" && (
                <Button
                  type="button"
                  variant="destructive"
                  loading={pending === `delete:${confirmAction.category.id}`}
                  disabled={pending !== null}
                  onClick={() =>
                    handleDeleteCategory(confirmAction.category.id)
                  }
                >
                  Delete category
                </Button>
              )}
              {confirmAction && confirmAction.type !== "delete" && (
                <Button
                  type="button"
                  loading={pending === `archive:${confirmAction.category.id}`}
                  disabled={pending !== null}
                  onClick={() =>
                    handleSetCategoryActive(confirmAction.category.id, false)
                  }
                >
                  Archive category
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <EventSetupFooter
          eventId={eventId}
          currentStep="tickets"
          actions={
            <Button
              type="button"
              loading={pending === "all"}
              disabled={pending !== null || categories.length === 0}
              onClick={saveAllCategories}
            >
              Save tickets
            </Button>
          }
        />
      </div>
    </Dialog>
  );
}
