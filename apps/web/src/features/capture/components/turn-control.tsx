import { useAtom } from "@effect/atom-react";
import {
  captureSettings,
  turnedClockwise,
  turnedCounterclockwise,
} from "@mimic-os/client-runtime/capture";
import type { Rotation } from "@mimic-os/domain/capture/rotation";
import { Button } from "@mimic-os/ui/components/button";
import { useId } from "react";

import { m } from "../../../paraglide/messages.js";

export const TurnControl = () => {
  const [settings, setSettings] = useAtom(captureSettings);
  const label = useId();
  const turnTo = (rotation: Rotation) => setSettings({ ...settings, rotation });

  return (
    <div role="group" aria-labelledby={label} className="flex flex-col gap-1.5">
      <span id={label} className="text-sm leading-none font-medium">
        {m.capture_picture()}
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => turnTo(turnedCounterclockwise(settings.rotation))}
        >
          {m.capture_turn_left()}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => turnTo(turnedClockwise(settings.rotation))}
        >
          {m.capture_turn_right()}
        </Button>
        <span className="text-sm text-muted-foreground">
          {m.capture_turned({ degrees: settings.rotation })}
        </span>
      </div>
    </div>
  );
};
