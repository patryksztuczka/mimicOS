import { pictureTurn } from "@mimic-os/client-runtime/capture";
import type { PictureSize } from "@mimic-os/domain/capture/picture-size";
import type { Rotation } from "@mimic-os/domain/capture/rotation";
import type { CSSProperties } from "react";

const TALLEST = "70svh";

const PERCENT = 100;

export const previewBox = (picture: PictureSize): CSSProperties => ({
  aspectRatio: `${picture.width} / ${picture.height}`,
  width: `min(100%, calc(${TALLEST} * ${picture.width} / ${picture.height}))`,
});

export const turnedPreview = (rotation: Rotation, picture: PictureSize): CSSProperties => ({
  width: `${(PERCENT * pictureTurn(rotation).size(picture).width) / picture.width}%`,
  transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
});
