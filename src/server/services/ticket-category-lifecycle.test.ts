import assert from "node:assert/strict";
import { test } from "node:test";
import type { EventStatus } from "@/lib/event-status";
import {
  deleteTicketCategoryLifecycle,
  setTicketCategoryActiveLifecycle,
  validateTicketCapacityLimit,
  type LifecycleEvent,
  type LifecycleTicketCategory,
  type TicketCategoryLifecycleStore,
} from "@/server/services/ticket-category-lifecycle";

type State = {
  organizationId: string;
  event: LifecycleEvent;
  categories: LifecycleTicketCategory[];
  registrationsByCategory: Record<string, number>;
};

function createState(
  overrides: Partial<{
    status: EventStatus;
    maxRegistrations: number | null;
    categories: LifecycleTicketCategory[];
    registrationsByCategory: Record<string, number>;
  }> = {},
): State {
  return {
    organizationId: "org-1",
    event: {
      id: "event-1",
      slug: "community-summit",
      status: overrides.status ?? "PUBLISHED",
      maxRegistrations:
        overrides.maxRegistrations === undefined
          ? 200
          : overrides.maxRegistrations,
    },
    categories: overrides.categories ?? [
      {
        id: "cat-1",
        name: "General Admission",
        description: "Standard entry",
        quantity: 50,
        soldCount: 0,
        isActive: true,
        order: 0,
      },
      {
        id: "cat-2",
        name: "VIP Pass",
        description: "Front row",
        quantity: 20,
        soldCount: 3,
        isActive: true,
        order: 1,
      },
    ],
    registrationsByCategory: overrides.registrationsByCategory ?? {
      "cat-2": 3,
    },
  };
}

function createStore(state: State): TicketCategoryLifecycleStore {
  return {
    async getOwnedEvent(eventId, organizationId) {
      if (
        state.event.id === eventId &&
        state.organizationId === organizationId
      ) {
        return state.event;
      }
      return null;
    },
    async listCategories(eventId) {
      return state.event.id === eventId ? [...state.categories] : [];
    },
    async countRegistrations(_eventId, categoryId) {
      return state.registrationsByCategory[categoryId] ?? 0;
    },
    async deleteEmptyCategory(_eventId, categoryId) {
      const index = state.categories.findIndex(
        (category) => category.id === categoryId && category.soldCount === 0,
      );
      if (index === -1) return false;
      state.categories.splice(index, 1);
      return true;
    },
    async setCategoryActive(_eventId, categoryId, isActive) {
      const category = state.categories.find((item) => item.id === categoryId);
      if (!category) return null;
      category.isActive = isActive;
      return { ...category };
    },
  };
}

test("owning organization can delete an empty category when another usable category remains", async () => {
  const state = createState();
  const result = await deleteTicketCategoryLifecycle(
    "event-1",
    "org-1",
    "cat-1",
    createStore(state),
  );

  assert.equal(result.ok, true);
  assert.deepEqual(
    state.categories.map((category) => category.id),
    ["cat-2"],
  );
});

test("non-owning organization cannot delete or archive a category", async () => {
  const state = createState();
  const store = createStore(state);

  const deleteResult = await deleteTicketCategoryLifecycle(
    "event-1",
    "other-org",
    "cat-1",
    store,
  );
  const archiveResult = await setTicketCategoryActiveLifecycle(
    "event-1",
    "other-org",
    "cat-2",
    false,
    store,
  );

  assert.deepEqual(deleteResult, { ok: false, error: "Event not found" });
  assert.deepEqual(archiveResult, { ok: false, error: "Event not found" });
  assert.equal(state.categories.length, 2);
});

test("categories with existing registrations cannot be deleted", async () => {
  const state = createState();
  const result = await deleteTicketCategoryLifecycle(
    "event-1",
    "org-1",
    "cat-2",
    createStore(state),
  );

  assert.equal(result.ok, false);
  assert.equal(state.categories.length, 2);

  const driftedState = createState({
    categories: [
      {
        id: "cat-1",
        name: "General",
        description: "",
        quantity: 10,
        soldCount: 0,
        isActive: true,
        order: 0,
      },
      {
        id: "cat-2",
        name: "Backup",
        description: "",
        quantity: 10,
        soldCount: 0,
        isActive: true,
        order: 1,
      },
    ],
    registrationsByCategory: { "cat-1": 1 },
  });
  const driftedResult = await deleteTicketCategoryLifecycle(
    "event-1",
    "org-1",
    "cat-1",
    createStore(driftedState),
  );

  assert.equal(driftedResult.ok, false);
  assert.equal(driftedState.categories.length, 2);
});

test("sold category can be archived and restored while preserving name and registration count", async () => {
  const state = createState();
  const store = createStore(state);

  const archived = await setTicketCategoryActiveLifecycle(
    "event-1",
    "org-1",
    "cat-2",
    false,
    store,
  );
  assert.equal(archived.ok, true);
  if (archived.ok) {
    assert.equal(archived.data.category.isActive, false);
    assert.equal(archived.data.category.name, "VIP Pass");
    assert.equal(archived.data.category.soldCount, 3);
  }
  assert.equal(state.registrationsByCategory["cat-2"], 3);

  const restored = await setTicketCategoryActiveLifecycle(
    "event-1",
    "org-1",
    "cat-2",
    true,
    store,
  );
  assert.equal(restored.ok, true);
  if (restored.ok) {
    assert.equal(restored.data.category.isActive, true);
    assert.equal(restored.data.category.name, "VIP Pass");
  }
});

test("cannot delete or archive the last usable category when the event is open for registration", async () => {
  const publishedSingle = createState({
    status: "PUBLISHED",
    categories: [
      {
        id: "cat-1",
        name: "Only Ticket",
        description: "",
        quantity: 10,
        soldCount: 0,
        isActive: true,
        order: 0,
      },
      {
        id: "cat-archived",
        name: "Old Ticket",
        description: "",
        quantity: 10,
        soldCount: 2,
        isActive: false,
        order: 1,
      },
    ],
  });

  const deleteBlocked = await deleteTicketCategoryLifecycle(
    "event-1",
    "org-1",
    "cat-1",
    createStore(publishedSingle),
  );
  const archiveBlocked = await setTicketCategoryActiveLifecycle(
    "event-1",
    "org-1",
    "cat-1",
    false,
    createStore(publishedSingle),
  );

  assert.equal(deleteBlocked.ok, false);
  assert.equal(archiveBlocked.ok, false);
  assert.equal(publishedSingle.categories[0]?.isActive, true);

  const draftSingle = createState({
    status: "DRAFT",
    categories: [
      {
        id: "cat-1",
        name: "Draft Ticket",
        description: "",
        quantity: 10,
        soldCount: 0,
        isActive: true,
        order: 0,
      },
    ],
  });
  const draftDelete = await deleteTicketCategoryLifecycle(
    "event-1",
    "org-1",
    "cat-1",
    createStore(draftSingle),
  );
  const draftArchive = await setTicketCategoryActiveLifecycle(
    "event-1",
    "org-1",
    "cat-1",
    false,
    createStore(draftSingle),
  );
  assert.equal(draftDelete.ok, false);
  assert.equal(draftArchive.ok, false);
});

test("restoring an archived category enforces event-wide maximum capacity", async () => {
  const state = createState({
    maxRegistrations: 60,
    categories: [
      {
        id: "cat-1",
        name: "General Admission",
        description: "",
        quantity: 50,
        soldCount: 0,
        isActive: true,
        order: 0,
      },
      {
        id: "cat-2",
        name: "VIP Pass",
        description: "",
        quantity: 20,
        soldCount: 3,
        isActive: false,
        order: 1,
      },
    ],
  });

  const blockedRestore = await setTicketCategoryActiveLifecycle(
    "event-1",
    "org-1",
    "cat-2",
    true,
    createStore(state),
  );
  assert.equal(blockedRestore.ok, false);
  assert.equal(state.categories[1]?.isActive, false);

  state.event.maxRegistrations = 70;
  const allowedRestore = await setTicketCategoryActiveLifecycle(
    "event-1",
    "org-1",
    "cat-2",
    true,
    createStore(state),
  );
  assert.equal(allowedRestore.ok, true);
  assert.equal(state.categories[1]?.isActive, true);
});

test("validateTicketCapacityLimit enforces event-wide max across active categories only", () => {
  const categories = [
    { id: "cat-1", quantity: 60, isActive: true },
    { id: "cat-2", quantity: 30, isActive: false },
  ];

  const overLimit = validateTicketCapacityLimit({
    maxRegistrations: 100,
    categories,
    quantity: 45,
    isActive: true,
  });
  assert.equal(overLimit.ok, false);
  assert.equal(overLimit.remainingCapacity, 40);

  const withinLimit = validateTicketCapacityLimit({
    maxRegistrations: 100,
    categories,
    quantity: 40,
    isActive: true,
  });
  assert.equal(withinLimit.ok, true);
});
