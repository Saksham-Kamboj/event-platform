import { model, models, Schema } from "mongoose";
const formFieldSchema = new Schema(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: {
      type: String,
      enum: [
        "text",
        "textarea",
        "email",
        "phone",
        "number",
        "select",
        "radio",
        "checkbox",
        "date",
        "file",
      ],
      required: true,
    },
    required: { type: Boolean, default: false },
    options: [String],
    validation: {
      min: Number,
      max: Number,
      minLength: Number,
      maxLength: Number,
    },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
formFieldSchema.index({ eventId: 1, key: 1 }, { unique: true });
export const FormFieldModel =
  models.FormField || model("FormField", formFieldSchema);
