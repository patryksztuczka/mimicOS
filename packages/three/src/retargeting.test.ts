import { Result } from "effect";
import { Object3D, Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vite-plus/test";

import { castFigure } from "./figure.ts";
import { emptyPosePositions, readPose } from "./pose-positions.ts";
import { bindRig, poseRig, standOnGround } from "./retargeting.ts";
import type { BoundRig } from "./retargeting.ts";
import { facingBack, figure, FIGURE_RIG, standing } from "./testing/index.ts";

const UP = new Vector3(0, 1, 0);

const FORWARD = new Vector3(0, 0, 1);

const LEFT = new Vector3(1, 0, 0);

const DOWN = new Vector3(0, -1, 0);

const CLOSE = 0.02;

const bound = (root: Object3D): BoundRig => Result.getOrThrow(bindRig(root, FIGURE_RIG));

const heading = (root: Object3D, from: string, to: string) => {
  const start = new Vector3();
  const end = new Vector3();

  root.getObjectByName(from)?.getWorldPosition(start);
  root.getObjectByName(to)?.getWorldPosition(end);

  return end.sub(start).normalize();
};

const posed = (root: Object3D, pose: ReturnType<typeof standing>) => {
  const positions = emptyPosePositions();

  readPose(pose, positions);
  poseRig(bound(root), positions);
  root.updateWorldMatrix(true, true);

  return root;
};

const carriedBy = (
  root: Object3D,
  name: string,
  restDirection: Vector3,
  pose: ReturnType<typeof standing>,
) => {
  const joint = root.getObjectByName(name) ?? root;

  const carried = restDirection
    .clone()
    .applyQuaternion(joint.getWorldQuaternion(new Quaternion()).invert());

  posed(root, pose);

  return carried.applyQuaternion(joint.getWorldQuaternion(new Quaternion()));
};

const facing = (root: Object3D) => {
  const forward = FORWARD.clone();
  const head = root.getObjectByName("head");

  if (head !== undefined) forward.transformDirection(head.matrixWorld);

  return forward;
};

const grounded = (root: Object3D, poses: ReadonlyArray<ReturnType<typeof standing>>) => {
  const rig = bound(root);
  const positions = emptyPosePositions();

  for (const pose of poses) {
    readPose(pose, positions);
    poseRig(rig, positions);
    standOnGround(rig);
  }

  return root;
};

const heightOf = (root: Object3D, name: string) =>
  root.getObjectByName(name)?.getWorldPosition(new Vector3()).y ?? Number.NaN;

const SQUATTING = standing({
  left_knee: [0.1, 0, -0.45],
  left_ankle: [0.1, 0.45, -0.45],
  left_foot_index: [0.1, 0.51, -0.6],
  right_knee: [-0.1, 0, -0.45],
  right_ankle: [-0.1, 0.45, -0.45],
  right_foot_index: [-0.1, 0.51, -0.6],
});

const FOOT_RESTS_AT = 0.08;

const TOES_REST_AT = 0.02;

describe("poseRig", () => {
  it("raises the arm the person raises, and leaves the other where it was", () => {
    const root = posed(
      figure({ limbsRestAlong: "y" }),
      standing({ left_elbow: [0.2, -0.8, 0], left_wrist: [0.2, -1.05, 0] }),
    );

    expect(heading(root, "upperarml", "lowerarml").angleTo(UP)).toBeLessThan(CLOSE);
    expect(heading(root, "upperarmr", "lowerarmr").angleTo(LEFT.clone().negate())).toBeLessThan(
      CLOSE,
    );
  });

  it("points the forearm at the camera when the wrist comes toward it", () => {
    const root = posed(
      figure({ limbsRestAlong: "y" }),
      standing({ left_wrist: [0.5, -0.5, -0.25] }),
    );

    expect(heading(root, "lowerarml", "wristl").angleTo(FORWARD)).toBeLessThan(CLOSE);
  });

  it("lifts the knee toward the camera and hangs the shin under it", () => {
    const root = posed(
      figure({ limbsRestAlong: "y" }),
      standing({
        left_knee: [0.1, 0.3, -0.3],
        left_ankle: [0.1, 0.75, -0.3],
        left_foot_index: [0.1, 0.81, -0.45],
      }),
    );

    expect(
      heading(root, "upperlegl", "lowerlegl").angleTo(new Vector3(0, -1, 1).normalize()),
    ).toBeLessThan(CLOSE);
    expect(heading(root, "lowerlegl", "footl").angleTo(DOWN)).toBeLessThan(CLOSE);
  });

  it("keeps the front of the thigh in front of it when the knee lifts", () => {
    const front = carriedBy(
      figure({ limbsRestAlong: "y" }),
      "upperlegl",
      FORWARD,
      standing({
        left_knee: [0.1, 0.3, -0.3],
        left_ankle: [0.1, 0.75, -0.3],
        left_foot_index: [0.1, 0.81, -0.45],
      }),
    );

    expect(front.angleTo(new Vector3(0, 1, 1).normalize())).toBeLessThan(CLOSE);
  });

  it("rolls the upper arm so that its front faces where the forearm goes", () => {
    const front = carriedBy(
      figure({ limbsRestAlong: "y" }),
      "upperarml",
      FORWARD,
      standing({ left_wrist: [0.5, -0.75, 0] }),
    );

    expect(front.angleTo(UP)).toBeLessThan(CLOSE);
  });

  it("looks straight ahead when the person does", () => {
    expect(
      facing(posed(figure({ limbsRestAlong: "y" }), standing())).angleTo(FORWARD),
    ).toBeLessThan(CLOSE);
  });

  it("poses a model whose file faces back like one that faces forward", () => {
    const root = posed(
      castFigure(facingBack({ limbsRestAlong: "y" }), { ...FIGURE_RIG, faces: "back" }),
      standing({ left_elbow: [0.2, -0.8, 0], left_wrist: [0.2, -1.05, 0] }),
    );

    expect(facing(root).angleTo(FORWARD)).toBeLessThan(CLOSE);
    expect(heading(root, "upperarml", "lowerarml").angleTo(UP)).toBeLessThan(CLOSE);
    expect(heading(root, "upperarmr", "lowerarmr").angleTo(LEFT.clone().negate())).toBeLessThan(
      CLOSE,
    );
    expect(heading(root, "footl", "toesl").z).toBeGreaterThan(0.9);
  });

  it("turns the head to the side the person looks to", () => {
    const root = posed(
      figure({ limbsRestAlong: "y" }),
      standing({
        left_ear: [0, -0.7, 0.08],
        right_ear: [0, -0.7, -0.08],
        left_eye: [0.08, -0.72, 0.03],
        right_eye: [0.08, -0.72, -0.03],
        nose: [0.1, -0.68, 0],
      }),
    );

    expect(facing(root).angleTo(LEFT)).toBeLessThan(CLOSE);
  });

  it("nods the head when the face drops below the ears", () => {
    const root = posed(
      figure({ limbsRestAlong: "y" }),
      standing({
        left_eye: [0.03, -0.66, -0.08],
        right_eye: [-0.03, -0.66, -0.08],
        nose: [0, -0.62, -0.1],
      }),
    );

    expect(facing(root).y).toBeLessThan(-0.5);
  });

  it("turns the chest with the shoulders", () => {
    const root = posed(
      figure({ limbsRestAlong: "y" }),
      standing({ left_shoulder: [0, -0.5, -0.2], right_shoulder: [0, -0.5, 0.2] }),
    );

    const chest = root.getObjectByName("chest");
    const across = LEFT.clone();

    if (chest !== undefined) across.transformDirection(chest.matrixWorld);

    expect(across.angleTo(FORWARD)).toBeLessThan(CLOSE);
  });

  it("poses a rig whose joints rest along another axis the same way", () => {
    const pose = standing({ left_elbow: [0.2, -0.8, 0], left_wrist: [0.2, -1.05, 0] });
    const alongY = posed(figure({ limbsRestAlong: "y" }), pose);
    const alongX = posed(figure({ limbsRestAlong: "x" }), pose);

    expect(
      heading(alongX, "upperarml", "lowerarml").angleTo(heading(alongY, "upperarml", "lowerarml")),
    ).toBeLessThan(CLOSE);
  });

  it("leaves a joint where it was when the camera cannot see its body points", () => {
    const root = figure({ limbsRestAlong: "y" });
    const before = heading(root, "upperlegl", "lowerlegl");

    posed(root, standing({ left_knee: [0.1, 0, -0.45] }, { left_knee: 0.1 }));

    expect(heading(root, "upperlegl", "lowerlegl").angleTo(before)).toBeLessThan(CLOSE);
  });
});

describe("standOnGround", () => {
  it("lowers the figure onto its feet when both knees bend", () => {
    const root = grounded(figure({ limbsRestAlong: "y" }), [SQUATTING]);

    expect(root.position.y).toBeLessThan(-0.15);
    expect(
      Math.min(heightOf(root, "footl") - FOOT_RESTS_AT, heightOf(root, "toesl") - TOES_REST_AT),
    ).toBeCloseTo(0, 5);
  });

  it("stands on the foot that stays down when the other one lifts", () => {
    const root = grounded(figure({ limbsRestAlong: "y" }), [
      standing({
        left_knee: [0.1, 0, -0.45],
        left_ankle: [0.1, 0.45, -0.45],
        left_foot_index: [0.1, 0.51, -0.6],
      }),
    ]);

    expect(root.position.y).toBeCloseTo(0, 5);
    expect(heightOf(root, "footr")).toBeCloseTo(FOOT_RESTS_AT, 5);
    expect(heightOf(root, "footl")).toBeGreaterThan(0.2);
  });

  it("stands up again when the knees straighten", () => {
    const root = grounded(figure({ limbsRestAlong: "y" }), [SQUATTING, standing()]);

    expect(root.position.y).toBeCloseTo(0, 5);
    expect(heightOf(root, "footl")).toBeCloseTo(FOOT_RESTS_AT, 5);
  });
});

describe("bindRig", () => {
  it("finds a joint whose name three.js rewrote, such as upperarm.l", () => {
    expect(Result.isSuccess(bindRig(figure({ limbsRestAlong: "y" }), FIGURE_RIG))).toBe(true);
  });

  it("leaves room for an arm raised straight up, with what its hand carries", () => {
    const { reach } = bound(figure({ limbsRestAlong: "y" }));

    expect(reach.max.y).toBeCloseTo(0.95 + 0.6, 5);
  });

  it("leaves room for an arm stretched out to either side", () => {
    const { reach } = bound(figure({ limbsRestAlong: "x" }));

    expect(reach.max.x).toBeCloseTo(0.2 + 0.6, 5);
    expect(reach.min.x).toBeCloseTo(-0.2 - 0.6, 5);
  });

  it("names every node the rig asks for and the model lacks", () => {
    const root = figure({ limbsRestAlong: "y" });

    root.getObjectByName("head")?.removeFromParent();

    expect(Result.getOrThrow(Result.flip(bindRig(root, FIGURE_RIG)))).toEqual(["head"]);
  });
});
