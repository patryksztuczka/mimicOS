import {
  CameraAccessDeniedError,
  CameraNotFoundError,
  CameraUnavailableError,
  PoseDetectionError,
  PoseDetectorLoadError,
} from "@mimic-os/client-runtime/capture";
import { describe, expect, it } from "vite-plus/test";

import { captureFailureMessage } from "./capture-failure.ts";

describe("captureFailureMessage", () => {
  it("tells the user what to do for each way capture can fail", () => {
    expect(captureFailureMessage(new CameraAccessDeniedError({}))).toMatch(/Allow the camera/);
    expect(captureFailureMessage(new CameraNotFoundError({}))).toMatch(/Connect a camera/);
    expect(captureFailureMessage(new CameraUnavailableError({ cause: "busy" }))).toMatch(
      /another app is using it/,
    );
    expect(
      captureFailureMessage(
        new PoseDetectorLoadError({ asset: "/models/pose.task", cause: "404" }),
      ),
    ).toMatch(/pose model did not load/);
    expect(captureFailureMessage(new PoseDetectionError({ cause: "lost context" }))).toMatch(
      /Tracking stopped/,
    );
  });
});
