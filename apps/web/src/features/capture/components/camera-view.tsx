import { useAtomSubscribe } from "@effect/atom-react";
import { latestFrame } from "@mimic-os/client-runtime/capture";
import { Option } from "effect";
import { useEffect, useRef } from "react";

import { drawSkeleton } from "./skeleton-drawing.ts";

export const CameraView = ({ preview }: { readonly preview: MediaStream }) => {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const picture = video.current;

    if (picture === null) return undefined;

    picture.srcObject = preview;

    return () => {
      picture.srcObject = null;
    };
  }, [preview]);

  useAtomSubscribe(latestFrame, (frame) => {
    const picture = video.current;
    const surface = canvas.current;
    const pen = surface?.getContext("2d") ?? null;

    if (picture === null || surface === null || pen === null) return;

    if (surface.width !== picture.videoWidth) surface.width = picture.videoWidth;

    if (surface.height !== picture.videoHeight) surface.height = picture.videoHeight;

    drawSkeleton(
      pen,
      Option.flatMap(frame, (tracked) => tracked.pose),
      surface,
    );
  });

  return (
    <div className="relative overflow-hidden rounded-[10px] bg-foreground">
      <video ref={video} autoPlay muted playsInline className="block w-full" />
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
};
