import {
  CameraAccessDeniedError,
  CameraNotFoundError,
  CameraUnavailableError,
} from "@mimic-os/client-runtime/capture";
import type { CaptureError } from "@mimic-os/client-runtime/capture";
import { Predicate } from "effect";

const NOT_FOUND: ReadonlySet<string> = new Set(["NotFoundError", "OverconstrainedError"]);

const nameOf = (cause: unknown) =>
  Predicate.hasProperty(cause, "name") && Predicate.isString(cause.name) ? cause.name : "";

export const cameraFailure = (cause: unknown): CaptureError => {
  const name = nameOf(cause);

  if (name === "NotAllowedError") return new CameraAccessDeniedError({});

  if (NOT_FOUND.has(name)) return new CameraNotFoundError({});

  return new CameraUnavailableError({ cause });
};
