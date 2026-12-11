import { model, models, Schema, InferSchemaType } from "mongoose";
const eventSetupProgressSchema = new Schema(
  {
    details: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },
    media: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },
    tickets: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },
    form: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },
    landing: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },
    publish: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },
  },
  { _id: false },
);

const eventSchema = new Schema(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    mode: { type: String, enum: ["ONLINE", "OFFLINE"], required: true },
    venue: String,
    meetingLink: String,
    organizerName: String,
    contactEmail: String,
    contactPhone: String,
    bannerUrl: String,
    logoUrl: String,
    galleryImages: { type: [String], default: [] },
    promotionalVideoUrl: String,
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"],
      default: "DRAFT",
    },
    maxRegistrations: {
      type: Number,
      min: [1, "Maximum registrations must be at least 1"],
      validate: {
        validator: (value: number | null | undefined) =>
          value === undefined || value === null || Number.isInteger(value),
        message: "Maximum registrations must be a whole number",
      },
    },
    registrationCount: { type: Number, default: 0 },
    registrationStart: Date,
    registrationEnd: {
      type: Date,
      validate: {
        validator: function (
          this: { registrationStart?: Date | null },
          value: Date | null | undefined,
        ) {
          if (!value || !this.registrationStart) return true;
          return value.getTime() > this.registrationStart.getTime();
        },
        message: "Registration end must be after registration start",
      },
    },
    setupRevision: { type: Number, default: 0 },
    setupChangesPending: { type: Number, default: 0 },
    ticketCapacityLockUntil: { type: Date, select: false },
    ticketCapacityLockId: { type: String, select: false },
    reviewedSetupRevision: Number,
    reviewedBy: { type: Schema.Types.ObjectId, ref: "Organization" },
    reviewedAt: Date,
    setupProgress: {
      type: eventSetupProgressSchema,
      default: () => ({}),
    },
  },
  { timestamps: true },
);
eventSchema.index({ organizationId: 1, date: 1 });
eventSchema.index({ status: 1, date: 1, createdAt: -1 });
export type Event = InferSchemaType<typeof eventSchema>;
export const EventModel = models.Event || model("Event", eventSchema);
