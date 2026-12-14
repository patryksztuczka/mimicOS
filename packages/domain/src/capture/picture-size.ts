import { Schema } from "effect";

const Pixels = Schema.Int.check(Schema.isGreaterThan(0));

export const PictureSize = Schema.Struct({
  width: Pixels,
  height: Pixels,
});

export type PictureSize = typeof PictureSize.Type;
