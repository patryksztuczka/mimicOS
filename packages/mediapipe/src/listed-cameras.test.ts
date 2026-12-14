import { assert, describe, it } from "@effect/vitest";
import { CameraId } from "@mimic-os/domain/capture/camera";
import { Option } from "effect";

import { camerasAmong } from "./listed-cameras.ts";
import type { ListedDevice } from "./listed-cameras.ts";

const builtIn: ListedDevice = {
  kind: "videoinput",
  deviceId: "a1",
  label: "FaceTime HD Camera",
};

const phone: ListedDevice = { kind: "videoinput", deviceId: "b2", label: "iPhone Camera" };

describe("camerasAmong", () => {
  it("lists every video input with its id and its name, in the system's order", () => {
    assert.deepStrictEqual(camerasAmong([builtIn, phone]), [
      { id: CameraId.make("a1"), name: Option.some("FaceTime HD Camera") },
      { id: CameraId.make("b2"), name: Option.some("iPhone Camera") },
    ]);
  });

  it("leaves out microphones and speakers", () => {
    const cameras = camerasAmong([
      { kind: "audioinput", deviceId: "m1", label: "MacBook Pro Microphone" },
      builtIn,
      { kind: "audiooutput", deviceId: "s1", label: "MacBook Pro Speakers" },
    ]);

    assert.deepStrictEqual(
      cameras.map((camera) => camera.id),
      [CameraId.make("a1")],
    );
  });

  it("lists a Camera without a name while the system keeps the name back", () => {
    assert.deepStrictEqual(camerasAmong([{ ...builtIn, label: "" }]), [
      { id: CameraId.make("a1"), name: Option.none() },
    ]);
  });

  it("leaves out a video input the system gives no id for, because it cannot be chosen", () => {
    assert.deepStrictEqual(camerasAmong([{ kind: "videoinput", deviceId: "", label: "" }]), []);
  });
});
