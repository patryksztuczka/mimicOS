import { Schema } from "effect";

export const ROTATIONS = [0, 90, 180, 270] as const;

export const Rotation = Schema.Literals(ROTATIONS);

export type Rotation = typeof Rotation.Type;
