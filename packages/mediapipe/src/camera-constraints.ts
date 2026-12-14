import type { CameraId } from "@mimic-os/domain/capture/camera";
import { Option } from "effect";

const IDEAL_PICTURE: MediaTrackConstraints = {
  width: { ideal: 1280 },
  height: { ideal: 720 },
};

export const cameraConstraints = (camera: Option.Option<CameraId>): MediaStreamConstraints => ({
  audio: false,
  video: Option.match(camera, {
    onNone: () => IDEAL_PICTURE,
    onSome: (id) => ({ ...IDEAL_PICTURE, deviceId: { exact: id } }),
  }),
});
