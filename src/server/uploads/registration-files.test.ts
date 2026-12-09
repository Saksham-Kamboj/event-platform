import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isRegistrationFileReference,
  registrationFileReferenceSchema,
} from "@/server/uploads/registration-files";

const validFile = {
  kind: "registration-file",
  publicId:
    "gatherly/events/507f1f77bcf86cd799439011/registrations/id-proof-a1",
  resourceType: "image",
  format: "png",
  mimeType: "image/png",
  originalFilename: "proof.png",
};

test("registration file references must belong to the requested event", () => {
  assert.equal(
    isRegistrationFileReference(validFile, "507f1f77bcf86cd799439011"),
    true,
  );
  assert.equal(
    isRegistrationFileReference(validFile, "507f1f77bcf86cd799439012"),
    false,
  );
});

test("registration file references reject inconsistent file metadata", () => {
  assert.equal(
    registrationFileReferenceSchema.safeParse(validFile).success,
    true,
  );
  assert.equal(
    registrationFileReferenceSchema.safeParse({
      ...validFile,
      mimeType: "application/pdf",
    }).success,
    false,
  );
});
