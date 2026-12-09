import { model, models, Schema } from "mongoose";
const sectionSchema = new Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: [
        "about",
        "schedule",
        "speakers",
        "sponsors",
        "venue",
        "faq",
        "contact",
      ],
      required: true,
    },
    visible: { type: Boolean, default: true },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false },
);
const landingPageSchema = new Schema(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      unique: true,
      required: true,
    },
    template: {
      type: String,
      enum: ["classic", "editorial"],
      default: "classic",
    },
    theme: {
      primary: { type: String, default: "#4f46e5" },
      font: { type: String, default: "Geist" },
    },
    headline: String,
    subheading: String,
    heroImageUrl: String,
    sections: [sectionSchema],
  },
  { timestamps: true },
);
export const LandingPageModel =
  models.LandingPage || model("LandingPage", landingPageSchema);
