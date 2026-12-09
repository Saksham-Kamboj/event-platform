import { model, models, Schema, type InferSchemaType } from "mongoose";
import { registrationFieldTypes } from "@/lib/validations/registration-form";

const registrationFieldSnapshotSchema = new Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, enum: registrationFieldTypes, required: true },
    order: { type: Number, required: true },
  },
  { _id: false },
);

const registrationSchema = new Schema(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    ticketCategoryId: {
      type: Schema.Types.ObjectId,
      ref: "TicketCategory",
      required: true,
    },
    registrationCode: { type: String, required: true, unique: true },
    confirmationEmailStatus: {
      type: String,
      enum: ["PENDING", "SENT", "FAILED", "NOT_CONFIGURED"],
      default: "PENDING",
    },
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, required: true },
    answers: { type: Schema.Types.Mixed, default: {} },
    formFieldSnapshots: {
      type: [registrationFieldSnapshotSchema],
      default: [],
    },
  },
  { timestamps: true },
);
registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, createdAt: -1 });
export const RegistrationModel =
  models.Registration || model("Registration", registrationSchema);
export type Registration = InferSchemaType<typeof registrationSchema>;
