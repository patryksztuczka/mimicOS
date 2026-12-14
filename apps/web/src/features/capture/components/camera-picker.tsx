import { useAtom, useAtomValue } from "@effect/atom-react";
import { cameras, captureSettings } from "@mimic-os/client-runtime/capture";
import { CameraId } from "@mimic-os/domain/capture/camera";
import { Label } from "@mimic-os/ui/components/label";
import { Option } from "effect";
import { AsyncResult } from "effect/reactivity";
import { useId } from "react";

import { m } from "../../../paraglide/messages.js";
import { cameraOptions } from "./camera-options.ts";

const SYSTEM_DEFAULT = "";

export const CameraPicker = () => {
  const [settings, setSettings] = useAtom(captureSettings);
  const listed = AsyncResult.getOrElse(useAtomValue(cameras), () => []);
  const id = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{m.capture_camera()}</Label>
      <select
        id={id}
        value={Option.getOrElse(settings.camera, () => SYSTEM_DEFAULT)}
        onChange={(event) =>
          setSettings({ ...settings, camera: CameraId.makeOption(event.target.value) })
        }
        className="h-9 max-w-[260px] min-w-[180px] rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <option value={SYSTEM_DEFAULT}>{m.capture_camera_default()}</option>
        {cameraOptions(listed, settings.camera).map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};
