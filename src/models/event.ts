import { model, models, Schema, InferSchemaType } from "mongoose";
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
    maxRegistrations: Number,
    registrationCount: { type: Number, default: 0 },
    registrationStart: Date,
    registrationEnd: Date,
    setupRevision: { type: Number, default: 0 },
    setupChangesPending: { type: Number, default: 0 },
    reviewedSetupRevision: Number,
    reviewedBy: { type: Schema.Types.ObjectId, ref: "Organization" },
    reviewedAt: Date,
  },
  { timestamps: true },
);
eventSchema.index({ organizationId: 1, date: 1 });
export type Event = InferSchemaType<typeof eventSchema>;
export const EventModel = models.Event || model("Event", eventSchema);
