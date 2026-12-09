import { model, models, Schema } from "mongoose";

const rateLimitBucketSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true },
});
rateLimitBucketSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimitBucketModel =
  models.RateLimitBucket || model("RateLimitBucket", rateLimitBucketSchema);
