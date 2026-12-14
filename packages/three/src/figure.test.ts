import { Vector3 } from "three";
import type { Object3D } from "three";
import { describe, expect, it } from "vite-plus/test";

import { castFigure } from "./figure.ts";
import type { Rig } from "./rig.ts";
import { facingBack, figure, FIGURE_RIG } from "./testing/index.ts";

const BACK_RIG: Rig = { ...FIGURE_RIG, faces: "back" };

const CLOSE = 1e-6;

const heading = (root: Object3D, from: string, to: string) => {
  const start = new Vector3();
  const end = new Vector3();

  root.updateWorldMatrix(true, true);
  root.getObjectByName(from)?.getWorldPosition(start);
  root.getObjectByName(to)?.getWorldPosition(end);

  return end.sub(start).normalize();
};

describe("castFigure", () => {
  it("leaves out what the rig hides and keeps the joints", () => {
    const cast = castFigure(figure({ limbsRestAlong: "y" }), FIGURE_RIG);

    expect(cast.getObjectByName("sword")).toBeUndefined();
    expect(cast.getObjectByName("wristr")).toBeDefined();
  });

  it("turns a model that faces back, so that the figure faces forward before any pose", () => {
    const cast = castFigure(facingBack({ limbsRestAlong: "y" }), BACK_RIG);

    expect(heading(cast, "footl", "toesl").z).toBeGreaterThan(0.9);
    expect(heading(cast, "upperarmr", "upperarml").x).toBeCloseTo(1, 5);
  });

  it("leaves a model that faces forward as it is", () => {
    const cast = castFigure(figure({ limbsRestAlong: "y" }), FIGURE_RIG);

    expect(heading(cast, "footl", "toesl").z).toBeGreaterThan(0.9);
    expect(heading(cast, "upperarmr", "upperarml").x).toBeCloseTo(1, 5);
  });

  it("stands the figure where the model stood", () => {
    const cast = castFigure(facingBack({ limbsRestAlong: "y" }), BACK_RIG);

    expect(cast.position.length()).toBeLessThan(CLOSE);
    expect(cast.getObjectByName("hips")?.getWorldPosition(new Vector3()).y).toBeCloseTo(0.5, 5);
  });

  it("leaves the model as it was, for the next figure cast from it", () => {
    const model = facingBack({ limbsRestAlong: "y" });

    castFigure(model, BACK_RIG);

    expect(heading(model, "footl", "toesl").z).toBeLessThan(-0.9);
  });

  it("poses one figure without moving another cast from the same model", () => {
    const model = figure({ limbsRestAlong: "y" });
    const first = castFigure(model, FIGURE_RIG);
    const second = castFigure(model, FIGURE_RIG);

    first.getObjectByName("head")?.rotateX(1);

    expect(second.getObjectByName("head")?.quaternion.x).toBe(0);
  });
});
