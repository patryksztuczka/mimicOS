import type { ImagePoint, WorldPoint } from "@mimic-os/domain/capture/landmark";
import type { PictureSize } from "@mimic-os/domain/capture/picture-size";
import type { Rotation } from "@mimic-os/domain/capture/rotation";

export interface PictureTurn {
  readonly size: (unturned: PictureSize) => PictureSize;
  readonly imagePoint: (unturned: ImagePoint) => ImagePoint;
  readonly worldPoint: (unturned: WorldPoint) => WorldPoint;
}

const kept = <A>(value: A): A => value;

const onItsSide = (size: PictureSize): PictureSize => ({ width: size.height, height: size.width });

const TURNS: Record<Rotation, PictureTurn> = {
  0: { size: kept, imagePoint: kept, worldPoint: kept },
  90: {
    size: onItsSide,
    imagePoint: ({ x, y }) => ({ x: 1 - y, y: x }),
    worldPoint: ({ x, y, z }) => ({ x: -y, y: x, z }),
  },
  180: {
    size: kept,
    imagePoint: ({ x, y }) => ({ x: 1 - x, y: 1 - y }),
    worldPoint: ({ x, y, z }) => ({ x: -x, y: -y, z }),
  },
  270: {
    size: onItsSide,
    imagePoint: ({ x, y }) => ({ x: y, y: 1 - x }),
    worldPoint: ({ x, y, z }) => ({ x: y, y: -x, z }),
  },
};

const CLOCKWISE: Record<Rotation, Rotation> = { 0: 90, 90: 180, 180: 270, 270: 0 };

const COUNTERCLOCKWISE: Record<Rotation, Rotation> = { 0: 270, 90: 0, 180: 90, 270: 180 };

export const pictureTurn = (rotation: Rotation): PictureTurn => TURNS[rotation];

export const turnedClockwise = (rotation: Rotation): Rotation => CLOCKWISE[rotation];

export const turnedCounterclockwise = (rotation: Rotation): Rotation => COUNTERCLOCKWISE[rotation];
