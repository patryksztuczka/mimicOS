import { BODY_POINTS } from "@mimic-os/domain/capture/body-point";
import type { BodyPoint } from "@mimic-os/domain/capture/body-point";
import type { Landmark } from "@mimic-os/domain/capture/landmark";
import type { Pose } from "@mimic-os/domain/capture/pose";
import { Object3D, Quaternion, Vector3 } from "three";

import type { Rig } from "../rig.ts";

type Metres = readonly [x: number, y: number, z: number];

const STANDING: Readonly<Record<BodyPoint, Metres>> = {
  nose: [0, -0.68, -0.1],
  left_eye_inner: [0.015, -0.72, -0.08],
  left_eye: [0.03, -0.72, -0.08],
  left_eye_outer: [0.045, -0.72, -0.07],
  right_eye_inner: [-0.015, -0.72, -0.08],
  right_eye: [-0.03, -0.72, -0.08],
  right_eye_outer: [-0.045, -0.72, -0.07],
  left_ear: [0.08, -0.7, 0],
  right_ear: [-0.08, -0.7, 0],
  mouth_left: [0.025, -0.64, -0.08],
  mouth_right: [-0.025, -0.64, -0.08],
  left_shoulder: [0.2, -0.5, 0],
  right_shoulder: [-0.2, -0.5, 0],
  left_elbow: [0.5, -0.5, 0],
  right_elbow: [-0.5, -0.5, 0],
  left_wrist: [0.75, -0.5, 0],
  right_wrist: [-0.75, -0.5, 0],
  left_pinky: [0.83, -0.5, 0.02],
  right_pinky: [-0.83, -0.5, 0.02],
  left_index: [0.84, -0.5, -0.02],
  right_index: [-0.84, -0.5, -0.02],
  left_thumb: [0.78, -0.5, -0.04],
  right_thumb: [-0.78, -0.5, -0.04],
  left_hip: [0.1, 0, 0],
  right_hip: [-0.1, 0, 0],
  left_knee: [0.1, 0.45, 0],
  right_knee: [-0.1, 0.45, 0],
  left_ankle: [0.1, 0.9, 0],
  right_ankle: [-0.1, 0.9, 0],
  left_heel: [0.1, 0.96, 0.05],
  right_heel: [-0.1, 0.96, 0.05],
  left_foot_index: [0.1, 0.96, -0.15],
  right_foot_index: [-0.1, 0.96, -0.15],
};

export const standing = (
  moved: Partial<Record<BodyPoint, Metres>> = {},
  visibility: Partial<Record<BodyPoint, number>> = {},
): Pose => ({
  // SAFETY: BODY_POINTS names every Body Point once, so the entries fill the whole record
  landmarks: Object.fromEntries(
    BODY_POINTS.map((point) => {
      const [x, y, z] = moved[point] ?? STANDING[point];

      return [
        point,
        { image: { x: 0, y: 0 }, world: { x, y, z }, visibility: visibility[point] ?? 1 },
      ];
    }),
  ) as Record<BodyPoint, Landmark>,
});

export interface FigureOptions {
  readonly limbsRestAlong: "x" | "y";
}

export const FIGURE_RIG: Rig = {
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
  hidden: ["sword"],
  faces: "forward",
};

const LIMB_AXIS = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0) };

const part = (parent: Object3D, name: string, at: Metres, resting?: Quaternion): Object3D => {
  const joint = new Object3D();

  joint.name = name;
  joint.position.set(...at);

  if (resting !== undefined) joint.quaternion.copy(resting);

  parent.attach(joint);

  return joint;
};

const limb = (
  parent: Object3D,
  options: FigureOptions,
  joints: ReadonlyArray<readonly [name: string, at: Metres]>,
): Object3D => {
  const heading = new Vector3();
  let attached = parent;

  for (const [index, [name, at]] of joints.entries()) {
    const next = joints[index + 1];

    if (next !== undefined)
      heading
        .set(...next[1])
        .sub(new Vector3(...at))
        .normalize();

    attached = part(
      attached,
      name,
      at,
      new Quaternion().setFromUnitVectors(LIMB_AXIS[options.limbsRestAlong], heading),
    );
  }

  return attached;
};

export const figure = (options: FigureOptions): Object3D => {
  const root = new Object3D();
  const hips = part(root, "hips", [0, 0.5, 0]);
  const chest = part(part(hips, "spine", [0, 0.6, 0]), "chest", [0, 0.75, 0]);

  part(chest, "head", [0, 1.05, 0]);

  for (const [letter, across] of [
    ["l", 1],
    ["r", -1],
  ] as const) {
    const hand = limb(chest, options, [
      [`upperarm${letter}`, [across * 0.2, 0.95, 0]],
      [`lowerarm${letter}`, [across * 0.45, 0.95, 0]],
      [`wrist${letter}`, [across * 0.7, 0.95, 0]],
    ]);

    part(hand, `fingers${letter}`, [across * 0.8, 0.95, 0]);
    limb(hips, options, [
      [`upperleg${letter}`, [across * 0.1, 0.5, 0]],
      [`lowerleg${letter}`, [across * 0.1, 0.27, 0]],
      [`foot${letter}`, [across * 0.1, 0.08, 0]],
      [`toes${letter}`, [across * 0.1, 0.02, 0.15]],
    ]);
  }

  const sword = root.getObjectByName("wristr");

  if (sword !== undefined) part(sword, "sword", [-0.7, 0.95, 0.1]);

  return root;
};

export const facingBack = (options: FigureOptions): Object3D => {
  const model = new Object3D();
  const turned = figure(options);

  turned.rotation.y = Math.PI;
  model.add(turned);

  return model;
};
