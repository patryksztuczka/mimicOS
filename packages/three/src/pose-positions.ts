import { BODY_POINTS } from "@mimic-os/domain/capture/body-point";
import type { BodyPoint } from "@mimic-os/domain/capture/body-point";
import type { WorldPoint } from "@mimic-os/domain/capture/landmark";
import type { Pose } from "@mimic-os/domain/capture/pose";
import { Vector3 } from "three";

export interface PosePositions {
  readonly at: Readonly<Record<BodyPoint, Vector3>>;
  readonly visibility: Record<BodyPoint, number>;
}

export const FOLLOWED_FROM = 0.5;

export const toCharacterSpace = (world: WorldPoint, into: Vector3): Vector3 =>
  into.set(world.x, -world.y, -world.z);

export const emptyPosePositions = (): PosePositions => ({
  // SAFETY: BODY_POINTS names every Body Point once, so the entries fill the whole record
  at: Object.fromEntries(BODY_POINTS.map((point) => [point, new Vector3()])) as Record<
    BodyPoint,
    Vector3
  >,
  // SAFETY: BODY_POINTS names every Body Point once, so the entries fill the whole record
  visibility: Object.fromEntries(BODY_POINTS.map((point) => [point, 0])) as Record<
    BodyPoint,
    number
  >,
});

export const readPose = (pose: Pose, into: PosePositions): void => {
  for (const point of BODY_POINTS) {
    const landmark = pose.landmarks[point];

    toCharacterSpace(landmark.world, into.at[point]);
    into.visibility[point] = landmark.visibility;
  }
};
