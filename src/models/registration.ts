import { model, models, Schema, type InferSchemaType } from "mongoose";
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
  },
  { timestamps: true },
);
registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, createdAt: -1 });
export const RegistrationModel =
  models.Registration || model("Registration", registrationSchema);
export type Registration = InferSchemaType<typeof registrationSchema>;
