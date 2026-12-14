export const JOINTS = [
  "hips",
  "chest",
  "head",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "leftToes",
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "rightToes",
] as const;

export type Joint = (typeof JOINTS)[number];

export interface Rig {
  readonly joints: Readonly<Record<Joint, string>>;
  readonly hidden: ReadonlyArray<string>;
  readonly faces: "forward" | "back";
}
