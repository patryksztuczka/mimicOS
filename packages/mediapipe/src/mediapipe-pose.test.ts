import { assert, describe, it } from "@effect/vitest";
import { pictureTurn } from "@mimic-os/client-runtime/capture";
import { BODY_POINTS } from "@mimic-os/domain/capture/body-point";
import { Option } from "effect";

import { poseFromResult } from "./mediapipe-pose.ts";

const POINT_COUNT = 33;

const imageLandmarks = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    x: index / 100,
    y: index / 50,
    z: 0,
    visibility: 0.9,
  }));

const worldLandmarks = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    x: index,
    y: -index,
    z: index / 2,
    visibility: 0.9,
  }));

const onePose = (count: number) => ({
  landmarks: [imageLandmarks(count)],
  worldLandmarks: [worldLandmarks(count)],
});

const UNTURNED = pictureTurn(0);

const NOSE = 0;

const LEFT_ANKLE = 27;

const RIGHT_ANKLE = 28;

const lyingWithTheHeadToTheRight = () => {
  const result = onePose(POINT_COUNT);
  const image = result.landmarks[0] ?? [];
  const world = result.worldLandmarks[0] ?? [];

  image[NOSE] = { x: 0.9, y: 0.5, z: 0, visibility: 0.9 };
  world[NOSE] = { x: 0.6, y: 0, z: -0.1, visibility: 0.9 };

  for (const ankle of [LEFT_ANKLE, RIGHT_ANKLE]) {
    image[ankle] = { x: 0.1, y: 0.5, z: 0, visibility: 0.9 };
    world[ankle] = { x: -0.8, y: 0, z: 0.1, visibility: 0.9 };
  }

  return result;
};

describe("poseFromResult", () => {
  it("is none when nobody is in the picture", () => {
    assert.isTrue(Option.isNone(poseFromResult({ landmarks: [], worldLandmarks: [] }, UNTURNED)));
  });

  it("names every MediaPipe landmark by its Body Point, in MediaPipe's order", () => {
    const pose = Option.getOrThrow(poseFromResult(onePose(POINT_COUNT), UNTURNED));

    assert.strictEqual(BODY_POINTS.length, POINT_COUNT);

    for (const [index, point] of BODY_POINTS.entries()) {
      assert.deepStrictEqual(pose.landmarks[point], {
        image: { x: index / 100, y: index / 50 },
        world: { x: index, y: -index, z: index / 2 },
        visibility: 0.9,
      });
    }
  });

  it("reads the position in the picture and the position in space from their own lists", () => {
    const pose = Option.getOrThrow(poseFromResult(onePose(POINT_COUNT), UNTURNED));

    assert.deepStrictEqual(pose.landmarks.left_wrist.image, { x: 0.15, y: 0.3 });
    assert.deepStrictEqual(pose.landmarks.left_wrist.world, { x: 15, y: -15, z: 7.5 });
  });

  it("keeps the visibility between 0 and 1", () => {
    const result = onePose(POINT_COUNT);
    const [nose, leftEyeInner] = result.landmarks[0] ?? [];

    if (nose !== undefined) nose.visibility = 1.2;

    if (leftEyeInner !== undefined) leftEyeInner.visibility = -0.1;

    const pose = Option.getOrThrow(poseFromResult(result, UNTURNED));

    assert.strictEqual(pose.landmarks.nose.visibility, 1);
    assert.strictEqual(pose.landmarks.left_eye_inner.visibility, 0);
  });

  it("reports a Body Point the result lacks as not visible", () => {
    const pose = Option.getOrThrow(poseFromResult(onePose(POINT_COUNT - 2), UNTURNED));

    assert.strictEqual(pose.landmarks.left_heel.visibility, 0.9);
    assert.strictEqual(pose.landmarks.left_foot_index.visibility, 0);
    assert.strictEqual(pose.landmarks.right_foot_index.visibility, 0);
  });

  it("takes the first pose when the result has several", () => {
    const first = onePose(POINT_COUNT);
    const second = onePose(POINT_COUNT);

    for (const landmark of second.landmarks[0] ?? []) landmark.visibility = 0.1;

    const pose = Option.getOrThrow(
      poseFromResult(
        {
          landmarks: [...first.landmarks, ...second.landmarks],
          worldLandmarks: [...first.worldLandmarks, ...second.worldLandmarks],
        },
        UNTURNED,
      ),
    );

    assert.strictEqual(pose.landmarks.nose.visibility, 0.9);
  });

  it("reports every Landmark in the turned picture, in the picture and in space", () => {
    const pose = Option.getOrThrow(poseFromResult(onePose(POINT_COUNT), pictureTurn(90)));

    assert.deepStrictEqual(pose.landmarks.left_wrist.image, { x: 0.7, y: 0.15 });
    assert.deepStrictEqual(pose.landmarks.left_wrist.world, { x: 15, y: 15, z: 7.5 });
    assert.strictEqual(pose.landmarks.left_wrist.visibility, 0.9);
  });

  it("stands a person upright who lies in the camera's picture with the head to the right", () => {
    const pose = Option.getOrThrow(poseFromResult(lyingWithTheHeadToTheRight(), pictureTurn(270)));

    const { nose, left_ankle: ankle } = pose.landmarks;

    assert.isTrue(Math.abs(nose.image.x - ankle.image.x) < 1e-9);
    assert.isTrue(nose.image.y < 0.2 && ankle.image.y > 0.8);
    assert.isTrue(nose.world.y < -0.5 && ankle.world.y > 0.7);
    assert.strictEqual(nose.world.z, -0.1);
  });
});
