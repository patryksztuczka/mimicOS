import { assert, describe, it } from "@effect/vitest";
import { CameraId } from "@mimic-os/domain/capture/camera";
import { Option } from "effect";

import { cameraConstraints } from "./camera-constraints.ts";

const IDEAL_PICTURE = { width: { ideal: 1280 }, height: { ideal: 720 } };

describe("cameraConstraints", () => {
  it("leaves the choice to the system when no Camera is chosen", () => {
    assert.deepStrictEqual(cameraConstraints(Option.none()), {
      audio: false,
      video: IDEAL_PICTURE,
    });
  });

  it("asks for exactly the chosen Camera, so another one never stands in for it", () => {
    assert.deepStrictEqual(cameraConstraints(Option.some(CameraId.make("phone"))), {
      audio: false,
      video: { ...IDEAL_PICTURE, deviceId: { exact: "phone" } },
    });
  });
});
