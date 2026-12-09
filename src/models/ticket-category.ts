import { model, models, Schema } from "mongoose";
const ticketCategorySchema = new Schema(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    description: String,
    quantity: { type: Number, required: true, min: 1 },
    soldCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
ticketCategorySchema.index(
  { eventId: 1, name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);
export const TicketCategoryModel =
  models.TicketCategory || model("TicketCategory", ticketCategorySchema);
