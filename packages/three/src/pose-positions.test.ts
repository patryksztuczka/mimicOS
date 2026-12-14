import { Vector3 } from "three";
import { describe, expect, it } from "vite-plus/test";

import { emptyPosePositions, readPose, toCharacterSpace } from "./pose-positions.ts";
import { standing } from "./testing/index.ts";

const converted = (x: number, y: number, z: number) => toCharacterSpace({ x, y, z }, new Vector3());

describe("toCharacterSpace", () => {
  it("puts a point above the hips and toward the camera up and in front of the character", () => {
    expect(converted(0, -0.5, -0.2).distanceTo(new Vector3(0, 0.5, 0.2))).toBe(0);
  });

  it("keeps the person's left, the right of the picture, on the character's left", () => {
    expect(converted(0.3, 0, 0).distanceTo(new Vector3(0.3, 0, 0))).toBe(0);
  });

  it("turns the axes and never mirrors them", () => {
    const right = toCharacterSpace({ x: 1, y: 0, z: 0 }, new Vector3());
    const down = toCharacterSpace({ x: 0, y: 1, z: 0 }, new Vector3());
    const away = toCharacterSpace({ x: 0, y: 0, z: 1 }, new Vector3());

    expect(right.cross(down).distanceTo(away)).toBe(0);
  });
});

describe("readPose", () => {
  it("reads where every body point is and how well the camera sees it", () => {
    const positions = emptyPosePositions();

    readPose(standing({ left_wrist: [0.2, -0.9, -0.3] }, { left_wrist: 0.4 }), positions);

    expect(positions.at.left_wrist.toArray()).toEqual([0.2, 0.9, 0.3]);
    expect(positions.visibility.left_wrist).toBe(0.4);
    expect(positions.visibility.right_wrist).toBe(1);
  });
});
