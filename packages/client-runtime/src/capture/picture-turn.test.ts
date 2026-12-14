import { assert, describe, it } from "@effect/vitest";
import { Rotation, ROTATIONS } from "@mimic-os/domain/capture/rotation";
import { Schema } from "effect";

import { pictureTurn, turnedClockwise, turnedCounterclockwise } from "./picture-turn.ts";

const LANDSCAPE = { width: 1280, height: 720 };

const InPicture = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }));

const Metres = Schema.Finite.check(Schema.isBetween({ minimum: -2, maximum: 2 }));

const TOLERANCE = 1e-9;

const near = (actual: number, expected: number) => Math.abs(actual - expected) < TOLERANCE;

describe("pictureTurn", () => {
  it("keeps the picture's size for no turn and a half turn", () => {
    assert.deepStrictEqual(pictureTurn(0).size(LANDSCAPE), LANDSCAPE);
    assert.deepStrictEqual(pictureTurn(180).size(LANDSCAPE), LANDSCAPE);
  });

  it("stands the picture on its side for a quarter turn either way", () => {
    assert.deepStrictEqual(pictureTurn(90).size(LANDSCAPE), { width: 720, height: 1280 });
    assert.deepStrictEqual(pictureTurn(270).size(LANDSCAPE), { width: 720, height: 1280 });
  });

  it("leaves a point where it is without a turn", () => {
    assert.deepStrictEqual(pictureTurn(0).imagePoint({ x: 0.2, y: 0.7 }), { x: 0.2, y: 0.7 });
    assert.deepStrictEqual(pictureTurn(0).worldPoint({ x: 0.4, y: -0.6, z: 0.1 }), {
      x: 0.4,
      y: -0.6,
      z: 0.1,
    });
  });

  it("carries the top left corner clockwise around the picture", () => {
    const topLeft = { x: 0, y: 0 };

    assert.deepStrictEqual(pictureTurn(90).imagePoint(topLeft), { x: 1, y: 0 });
    assert.deepStrictEqual(pictureTurn(180).imagePoint(topLeft), { x: 1, y: 1 });
    assert.deepStrictEqual(pictureTurn(270).imagePoint(topLeft), { x: 0, y: 1 });
  });

  it("puts a head at the right edge on top after three quarter turns", () => {
    const head = pictureTurn(270).imagePoint({ x: 0.9, y: 0.4 });

    assert.isTrue(near(head.x, 0.4) && near(head.y, 0.1));
  });

  it("turns a direction in space with the picture and keeps its depth", () => {
    const towardTheRightEdge = { x: 0.7, y: 0.1, z: -0.2 };

    assert.deepStrictEqual(pictureTurn(90).worldPoint(towardTheRightEdge), {
      x: -0.1,
      y: 0.7,
      z: -0.2,
    });
    assert.deepStrictEqual(pictureTurn(180).worldPoint(towardTheRightEdge), {
      x: -0.7,
      y: -0.1,
      z: -0.2,
    });
    assert.deepStrictEqual(pictureTurn(270).worldPoint(towardTheRightEdge), {
      x: 0.1,
      y: -0.7,
      z: -0.2,
    });
  });

  it.prop(
    "turns a point in the picture and the same point in space the same way round",
    [Rotation, InPicture, InPicture],
    ([rotation, x, y]) => {
      const turn = pictureTurn(rotation);
      const inPicture = turn.imagePoint({ x, y });
      const inSpace = turn.worldPoint({ x: x - 0.5, y: y - 0.5, z: 0 });

      return near(inPicture.x - 0.5, inSpace.x) && near(inPicture.y - 0.5, inSpace.y);
    },
  );

  it.prop(
    "turns by the next Rotation as it turns by this one and then a quarter more",
    [Rotation, InPicture, InPicture, Metres],
    ([rotation, x, y, z]) => {
      const quarter = pictureTurn(90);
      const first = pictureTurn(rotation);
      const next = pictureTurn(turnedClockwise(rotation));
      const inPicture = next.imagePoint({ x, y });
      const inPictureBySteps = quarter.imagePoint(first.imagePoint({ x, y }));
      const inSpace = next.worldPoint({ x, y, z });
      const inSpaceBySteps = quarter.worldPoint(first.worldPoint({ x, y, z }));

      return (
        near(inPicture.x, inPictureBySteps.x) &&
        near(inPicture.y, inPictureBySteps.y) &&
        near(inSpace.x, inSpaceBySteps.x) &&
        near(inSpace.y, inSpaceBySteps.y) &&
        inSpace.z === z
      );
    },
  );
});

describe("turnedClockwise and turnedCounterclockwise", () => {
  it("go around in quarter turns and come back after four", () => {
    assert.deepStrictEqual(
      ROTATIONS.map((rotation) => turnedClockwise(rotation)),
      [90, 180, 270, 0],
    );
    assert.deepStrictEqual(
      ROTATIONS.map((rotation) => turnedCounterclockwise(rotation)),
      [270, 0, 90, 180],
    );
  });

  it("undo each other", () => {
    for (const rotation of ROTATIONS) {
      assert.strictEqual(turnedCounterclockwise(turnedClockwise(rotation)), rotation);
    }
  });
});
