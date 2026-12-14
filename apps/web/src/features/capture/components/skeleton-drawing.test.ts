import { BODY_POINTS, BONES } from "@mimic-os/domain/capture/body-point";
import type { BodyPoint } from "@mimic-os/domain/capture/body-point";
import { Pose } from "@mimic-os/domain/capture/pose";
import { Option, Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { drawSkeleton, VISIBLE_FROM } from "./skeleton-drawing.ts";
import type { Pen } from "./skeleton-drawing.ts";

const SIZE = { width: 640, height: 480 };

const recordingPen = () => {
  const calls: Array<string> = [];

  const pen: Pen = {
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 0,
    lineCap: "butt",
    clearRect: (x, y, width, height) => void calls.push(`clearRect ${x} ${y} ${width} ${height}`),
    beginPath: () => void calls.push("beginPath"),
    moveTo: (x, y) => void calls.push(`moveTo ${x} ${y}`),
    lineTo: (x, y) => void calls.push(`lineTo ${x} ${y}`),
    arc: (x, y) => void calls.push(`arc ${x} ${y}`),
    stroke: () => void calls.push("stroke"),
    fill: () => void calls.push("fill"),
  };

  return { pen, calls };
};

const poseWith = (visibility: Partial<Record<BodyPoint, number>>) =>
  Schema.decodeUnknownSync(Pose)({
    landmarks: Object.fromEntries(
      BODY_POINTS.map((point, index) => [
        point,
        {
          image: { x: index / 64, y: index / 48 },
          world: { x: 0, y: 0, z: 0 },
          visibility: visibility[point] ?? 1,
        },
      ]),
    ),
  });

const started = (calls: ReadonlyArray<string>, verb: string) =>
  calls.filter((call) => call.startsWith(`${verb} `));

describe("drawSkeleton", () => {
  it("only clears the picture when nobody is in it", () => {
    const { pen, calls } = recordingPen();

    drawSkeleton(pen, Option.none(), SIZE);

    expect(calls).toEqual(["clearRect 0 0 640 480"]);
  });

  it("clears the last skeleton before it draws the next", () => {
    const { pen, calls } = recordingPen();

    drawSkeleton(pen, Option.some(poseWith({})), SIZE);

    expect(calls.at(0)).toBe("clearRect 0 0 640 480");
  });

  it("draws a line for every bone and a dot for every body point, in picture pixels", () => {
    const { pen, calls } = recordingPen();

    drawSkeleton(pen, Option.some(poseWith({})), SIZE);

    expect(started(calls, "moveTo")).toHaveLength(BONES.length);
    expect(started(calls, "lineTo")).toHaveLength(BONES.length);
    expect(started(calls, "arc")).toHaveLength(BODY_POINTS.length);
    expect(calls).toContain("moveTo 110 110");
    expect(calls).toContain("lineTo 120 120");
    expect(calls).toContain("arc 150 150");
  });

  it("draws in the turned picture's pixels when the picture stands on its side", () => {
    const { pen, calls } = recordingPen();

    drawSkeleton(pen, Option.some(poseWith({})), { width: 480, height: 640 });

    expect(calls.at(0)).toBe("clearRect 0 0 480 640");
    expect(calls).toContain("arc 112.5 200");
  });

  it("leaves out a body point that is not visible, and every bone that ends in it", () => {
    const { pen, calls } = recordingPen();
    const hidden = BONES.filter((bone) => bone.includes("left_wrist"));

    drawSkeleton(pen, Option.some(poseWith({ left_wrist: VISIBLE_FROM - 0.01 })), SIZE);

    expect(started(calls, "moveTo")).toHaveLength(BONES.length - hidden.length);
    expect(started(calls, "arc")).toHaveLength(BODY_POINTS.length - 1);
    expect(calls).not.toContain("arc 150 150");
  });

  it("draws a body point that is exactly as visible as the threshold", () => {
    const { pen, calls } = recordingPen();

    drawSkeleton(pen, Option.some(poseWith({ left_wrist: VISIBLE_FROM })), SIZE);

    expect(calls).toContain("arc 150 150");
  });
});
