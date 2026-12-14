import { useAtomSubscribe } from "@effect/atom-react";
import { latestFrame } from "@mimic-os/client-runtime/capture";
import type { PictureSize } from "@mimic-os/domain/capture/picture-size";
import type { Rotation } from "@mimic-os/domain/capture/rotation";
import { Option } from "effect";
import { useEffect, useRef } from "react";

import { previewBox, turnedPreview } from "./preview-layout.ts";
import { drawSkeleton } from "./skeleton-drawing.ts";

export const CameraView = ({
  preview,
  rotation,
  picture,
}: {
  readonly preview: MediaStream;
  readonly rotation: Rotation;
  readonly picture: PictureSize;
}) => {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const camera = video.current;

    if (camera === null) return undefined;

    camera.srcObject = preview;

    return () => {
      camera.srcObject = null;
    };
  }, [preview]);

  useAtomSubscribe(latestFrame, (frame) => {
    const pen = canvas.current?.getContext("2d") ?? null;

    if (pen === null) return;

    drawSkeleton(
      pen,
      Option.flatMap(frame, (tracked) => tracked.pose),
      picture,
    );
  });

  return (
    <div
      className="relative mx-auto overflow-hidden rounded-[10px] bg-foreground"
      style={previewBox(picture)}
    >
      <video
        ref={video}
        autoPlay
        muted
        playsInline
        className="absolute top-1/2 left-1/2 block max-w-none"
        style={turnedPreview(rotation, picture)}
      />
      <canvas
        ref={canvas}
        width={picture.width}
        height={picture.height}
        className="absolute inset-0 size-full"
      />
    </div>
  );
};
