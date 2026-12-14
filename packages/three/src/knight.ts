import type { Rig } from "./rig.ts";

export const KNIGHT: Rig = {
  joints: {
    hips: "hips",
    chest: "chest",
    head: "head",
    leftUpperArm: "upperarm.l",
    leftLowerArm: "lowerarm.l",
    leftHand: "wrist.l",
    rightUpperArm: "upperarm.r",
    rightLowerArm: "lowerarm.r",
    rightHand: "wrist.r",
    leftUpperLeg: "upperleg.l",
    leftLowerLeg: "lowerleg.l",
    leftFoot: "foot.l",
    leftToes: "toes.l",
    rightUpperLeg: "upperleg.r",
    rightLowerLeg: "lowerleg.r",
    rightFoot: "foot.r",
    rightToes: "toes.r",
  },
  hidden: [
    "1H_Sword",
    "2H_Sword",
    "1H_Sword_Offhand",
    "Badge_Shield",
    "Rectangle_Shield",
    "Round_Shield",
    "Spike_Shield",
  ],
  faces: "forward",
};
