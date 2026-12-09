import { model, models, Schema, InferSchemaType } from "mongoose";
const organizationSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: { type: String, required: true },
    passwordHash: { type: String, required: true, select: false },
    sessionVersion: { type: Number, default: 0, select: false },
    passwordResetTokenHash: { type: String, select: false, index: true },
    passwordResetExpiresAt: { type: Date, select: false },
    logoUrl: String,
    description: String,
    role: { type: String, enum: ["ORG", "ADMIN"] as const, default: "ORG" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export type Organization = InferSchemaType<typeof organizationSchema>;
export const OrganizationModel =
  models.Organization || model("Organization", organizationSchema);
