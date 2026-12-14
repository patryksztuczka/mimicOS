import type { FrameStatistics } from "@mimic-os/client-runtime/capture";
import { Option } from "effect";

import { m } from "../../../paraglide/messages.js";

const Reading = ({ label, value }: { readonly label: string; readonly value: string }) => (
  <div className="flex flex-col gap-1">
    <dt className="text-[13px] text-muted-foreground">{label}</dt>
    <dd className="font-mono text-[17px]">{value}</dd>
  </div>
);

export const FrameStatisticsLine = ({
  statistics,
}: {
  readonly statistics: Option.Option<FrameStatistics>;
}) =>
  Option.match(statistics, {
    onNone: () => (
      <p role="status" className="text-[15px] text-muted-foreground">
        {m.capture_measuring()}
      </p>
    ),
    onSome: ({ framesPerSecond, trackingMillis, skippedFrames }) => (
      <dl className="grid grid-cols-3 gap-4">
        <Reading
          label={m.capture_frame_rate()}
          value={m.capture_frames_per_second({ rate: framesPerSecond.toFixed(1) })}
        />
        <Reading
          label={m.capture_tracking_time()}
          value={m.capture_milliseconds({ millis: trackingMillis.toFixed(1) })}
        />
        <Reading label={m.capture_skipped_frames()} value={String(skippedFrames)} />
      </dl>
    ),
  });
