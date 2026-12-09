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
import { ticketCategoryInputSchema } from "@/lib/validations/ticket-category";
import { saveTicketCategory } from "@/server/actions/ticket-categories";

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

type Props = {
  eventId: string;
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
  categories: initialCategories,
  maxRegistrations,
  registrationCount,
}: Props) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories.map(toDraft));
  const [newCategory, setNewCategory] = useState(emptyCategory);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");

  function updateCategory(
    id: string,
    key: "name" | "description" | "quantity",
    value: string,
  ) {
    setCategories((current) =>
      current.map((category) =>
        category.id === id ? { ...category, [key]: value } : category,
      ),
    );
    setError("");
  }

  async function saveCategory(
    category: Omit<TicketCategoryDraft, "id" | "soldCount" | "order">,
    categoryId: string | null,
  ) {
    setError("");
    const parsed = ticketCategoryInputSchema.safeParse(category);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? "Check the ticket category";
      setError(message);
      toast.error(message);
      return;
    }

    const pendingKey = categoryId ?? "new";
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
    <div className="space-y-5">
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
            Each ticket category has its own quantity. The event-wide limit can
            stop registrations before a category sells out.
          </p>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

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
                    onChange={(event) =>
                      updateCategory(
                        category.id,
                        "name",
                        event.currentTarget.value,
                      )
                    }
                  />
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
                    onChange={(event) =>
                      updateCategory(
                        category.id,
                        "quantity",
                        event.currentTarget.value,
                      )
                    }
                  />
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
                  onChange={(event) =>
                    updateCategory(
                      category.id,
                      "description",
                      event.currentTarget.value,
                    )
                  }
                  placeholder="What does this ticket include?"
                />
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

      <Card>
        <CardHeader>
          <CardTitle>Add ticket category</CardTitle>
          <CardDescription>
            Create another free ticket type for this event.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new-ticket-name">Category name</Label>
              <Input
                id="new-ticket-name"
                value={newCategory.name}
                maxLength={80}
                disabled={pending !== null}
                onChange={(event) => {
                  const name = event.currentTarget.value;
                  setNewCategory((current) => ({
                    ...current,
                    name,
                  }));
                  setError("");
                }}
                placeholder="Student pass"
              />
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
                onChange={(event) => {
                  const quantity = event.currentTarget.value;
                  setNewCategory((current) => ({
                    ...current,
                    quantity,
                  }));
                  setError("");
                }}
              />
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
              onChange={(event) => {
                const description = event.currentTarget.value;
                setNewCategory((current) => ({
                  ...current,
                  description,
                }));
                setError("");
              }}
              placeholder="What does this ticket include?"
            />
          </div>
          <div className="flex justify-end">
            <Button
              type="button"
              loading={pending === "new"}
              disabled={pending !== null}
              onClick={() => saveCategory(newCategory, null)}
            >
              Add category
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
