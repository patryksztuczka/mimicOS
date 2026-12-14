import { CameraId } from "@mimic-os/domain/capture/camera";
import type { Camera } from "@mimic-os/domain/capture/camera";
import { Option, String } from "effect";

export type ListedDevice = Pick<MediaDeviceInfo, "kind" | "deviceId" | "label">;

export const camerasAmong = (devices: ReadonlyArray<ListedDevice>): ReadonlyArray<Camera> =>
  devices.flatMap((device) =>
    device.kind === "videoinput"
      ? Option.match(CameraId.makeOption(device.deviceId), {
          onNone: () => [],
          onSome: (id) => [{ id, name: Option.liftPredicate(device.label, String.isNonEmpty) }],
        })
      : [],
  );
