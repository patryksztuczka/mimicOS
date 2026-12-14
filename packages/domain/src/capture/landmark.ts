import { Schema } from "effect";

export const ImagePoint = Schema.Struct({
  x: Schema.Finite,
  y: Schema.Finite,
});

export type ImagePoint = typeof ImagePoint.Type;

export const WorldPoint = Schema.Struct({
  x: Schema.Finite,
  y: Schema.Finite,
  z: Schema.Finite,
});

export type WorldPoint = typeof WorldPoint.Type;

export const Visibility = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }));

export type Visibility = typeof Visibility.Type;

export const Landmark = Schema.Struct({
  image: ImagePoint,
  world: WorldPoint,
  visibility: Visibility,
});

export type Landmark = typeof Landmark.Type;
