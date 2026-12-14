import { assert, describe, it } from "@effect/vitest";
import { CameraUnavailableError } from "@mimic-os/client-runtime/capture";
import { Schema } from "effect";

import { cameraFailure } from "./camera-failure.ts";

describe("cameraFailure", () => {
  it("is an access refusal when the user or the system said no", () => {
    assert.strictEqual(
      cameraFailure(new DOMException("Permission denied", "NotAllowedError"))._tag,
      "CameraAccessDeniedError",
    );
  });

  it("is a missing camera when there is none or none fits", () => {
    for (const name of ["NotFoundError", "OverconstrainedError"]) {
      assert.strictEqual(
        cameraFailure(new DOMException("Requested device not found", name))._tag,
        "CameraNotFoundError",
      );
    }
  });

  it("is an unavailable camera for anything else, and keeps the cause", () => {
    const busy = new DOMException("Could not start video source", "NotReadableError");
    const failure = cameraFailure(busy);

    assert.isTrue(Schema.is(CameraUnavailableError)(failure) && failure.cause === busy);
  });

  it("is an unavailable camera for a cause without a name", () => {
    assert.strictEqual(cameraFailure("no mediaDevices")._tag, "CameraUnavailableError");
  });
});
