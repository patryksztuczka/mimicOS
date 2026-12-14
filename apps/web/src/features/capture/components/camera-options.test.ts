import { CameraId } from "@mimic-os/domain/capture/camera";
import type { Camera } from "@mimic-os/domain/capture/camera";
import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { cameraOptions } from "./camera-options.ts";

const builtIn: Camera = { id: CameraId.make("a1"), name: Option.some("FaceTime HD Camera") };

const phone: Camera = { id: CameraId.make("b2"), name: Option.some("iPhone Camera") };

const unnamed = (id: string): Camera => ({ id: CameraId.make(id), name: Option.none() });

const labels = (listed: ReadonlyArray<Camera>, chosen: Option.Option<CameraId> = Option.none()) =>
  cameraOptions(listed, chosen).map((option) => option.label);

describe("cameraOptions", () => {
  it("offers every Camera under its name, in the system's order", () => {
    expect(cameraOptions([builtIn, phone], Option.none())).toEqual([
      { id: "a1", label: "FaceTime HD Camera" },
      { id: "b2", label: "iPhone Camera" },
    ]);
  });

  it("numbers the Cameras while the system keeps their names back", () => {
    expect(labels([unnamed("a1"), unnamed("b2")])).toEqual(["Camera 1", "Camera 2"]);
  });

  it("numbers a Camera without a name by its place among all of them", () => {
    expect(labels([builtIn, unnamed("b2")])).toEqual(["FaceTime HD Camera", "Camera 2"]);
  });

  it("offers nothing when the system lists no Camera", () => {
    expect(cameraOptions([], Option.none())).toEqual([]);
  });

  it("adds nothing for a chosen Camera that is listed", () => {
    expect(labels([builtIn, phone], Option.some(phone.id))).toEqual([
      "FaceTime HD Camera",
      "iPhone Camera",
    ]);
  });

  it("keeps a chosen Camera that is gone, and says it is not connected", () => {
    expect(cameraOptions([builtIn], Option.some(phone.id))).toEqual([
      { id: "a1", label: "FaceTime HD Camera" },
      { id: "b2", label: "Camera not connected" },
    ]);
  });
});
