import type { CaptureError } from "@mimic-os/client-runtime/capture";
import { Match } from "effect";

import { m } from "../../../paraglide/messages.js";

export const captureFailureMessage = (error: CaptureError): string =>
  Match.valueTags(error, {
    CameraAccessDeniedError: () => m.capture_camera_denied(),
    CameraNotFoundError: () => m.capture_camera_not_found(),
    CameraUnavailableError: () => m.capture_camera_unavailable(),
    PoseDetectorLoadError: () => m.capture_detector_not_loaded(),
    PoseDetectionError: () => m.capture_detection_failed(),
  });
