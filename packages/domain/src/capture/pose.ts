import { Schema } from "effect";

import { BodyPoint } from "./body-point.ts";
import { Landmark } from "./landmark.ts";

export const Pose = Schema.Struct({
  landmarks: Schema.Record(BodyPoint, Landmark),
});

export type Pose = typeof Pose.Type;
