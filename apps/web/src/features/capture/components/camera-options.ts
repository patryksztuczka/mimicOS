import type { Camera, CameraId } from "@mimic-os/domain/capture/camera";
import { Option } from "effect";

import { m } from "../../../paraglide/messages.js";

export interface CameraOption {
  readonly id: CameraId;
  readonly label: string;
}

export const cameraOptions = (
  listed: ReadonlyArray<Camera>,
  chosen: Option.Option<CameraId>,
): ReadonlyArray<CameraOption> => {
  const offered = listed.map((camera, index) => ({
    id: camera.id,
    label: Option.getOrElse(camera.name, () => m.capture_camera_numbered({ number: index + 1 })),
  }));

  const missing = Option.filter(chosen, (id) => listed.every((camera) => camera.id !== id));

  return Option.match(missing, {
    onNone: () => offered,
    onSome: (id) => [...offered, { id, label: m.capture_camera_missing() }],
  });
};
