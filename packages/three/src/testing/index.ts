import { BODY_POINTS } from "@mimic-os/domain/capture/body-point";
import type { BodyPoint } from "@mimic-os/domain/capture/body-point";
import type { Landmark } from "@mimic-os/domain/capture/landmark";
import type { Pose } from "@mimic-os/domain/capture/pose";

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
