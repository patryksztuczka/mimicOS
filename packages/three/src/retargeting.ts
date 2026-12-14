import type { BodyPoint } from "@mimic-os/domain/capture/body-point";
import { Predicate, Result } from "effect";
import { Box3, Matrix4, PropertyBinding, Quaternion, Vector3 } from "three";
import type { Object3D } from "three";

import { FOLLOWED_FROM } from "./pose-positions.ts";
import type { PosePositions } from "./pose-positions.ts";
import { JOINTS } from "./rig.ts";
import type { Joint, Rig } from "./rig.ts";

type BodySpot = BodyPoint | readonly [BodySpot, BodySpot];

interface Heading {
  readonly from: BodySpot;
  readonly to: BodySpot;
}

type Direction = "left" | "up" | "forward" | "back";

type RestHeading = readonly [from: Joint, to: Joint] | Direction;

interface Aim {
  readonly joint: Joint;
  readonly along: Heading;
  readonly restAlong: RestHeading;
  readonly toward: Heading;
  readonly restToward: RestHeading;
}

const arm = (side: "left" | "right"): ReadonlyArray<Aim> => [
  {
    joint: `${side}UpperArm`,
    along: { from: `${side}_shoulder`, to: `${side}_elbow` },
    restAlong: [`${side}UpperArm`, `${side}LowerArm`],
    toward: { from: `${side}_elbow`, to: `${side}_wrist` },
    restToward: "forward",
  },
  {
    joint: `${side}LowerArm`,
    along: { from: `${side}_elbow`, to: `${side}_wrist` },
    restAlong: [`${side}LowerArm`, `${side}Hand`],
    toward: { from: `${side}_elbow`, to: `${side}_shoulder` },
    restToward: "forward",
  },
];

const leg = (side: "left" | "right"): ReadonlyArray<Aim> => [
  {
    joint: `${side}UpperLeg`,
    along: { from: `${side}_hip`, to: `${side}_knee` },
    restAlong: [`${side}UpperLeg`, `${side}LowerLeg`],
    toward: { from: `${side}_knee`, to: `${side}_ankle` },
    restToward: "back",
  },
  {
    joint: `${side}LowerLeg`,
    along: { from: `${side}_knee`, to: `${side}_ankle` },
    restAlong: [`${side}LowerLeg`, `${side}Foot`],
    toward: { from: `${side}_knee`, to: `${side}_hip` },
    restToward: "back",
  },
  {
    joint: `${side}Foot`,
    along: { from: `${side}_ankle`, to: `${side}_foot_index` },
    restAlong: [`${side}Foot`, `${side}Toes`],
    toward: { from: `${side}_ankle`, to: `${side}_knee` },
    restToward: "up",
  },
];

const HIPS_MIDDLE: BodySpot = ["left_hip", "right_hip"];

const SHOULDERS_MIDDLE: BodySpot = ["left_shoulder", "right_shoulder"];

const EARS_MIDDLE: BodySpot = ["left_ear", "right_ear"];

const EYES_MIDDLE: BodySpot = ["left_eye", "right_eye"];

const CHEEKBONES_MIDDLE: BodySpot = [EYES_MIDDLE, "nose"];

export const AIMS: ReadonlyArray<Aim> = [
  {
    joint: "hips",
    along: { from: HIPS_MIDDLE, to: SHOULDERS_MIDDLE },
    restAlong: ["hips", "chest"],
    toward: { from: "right_hip", to: "left_hip" },
    restToward: ["rightUpperLeg", "leftUpperLeg"],
  },
  {
    joint: "chest",
    along: { from: HIPS_MIDDLE, to: SHOULDERS_MIDDLE },
    restAlong: ["chest", "head"],
    toward: { from: "right_shoulder", to: "left_shoulder" },
    restToward: ["rightUpperArm", "leftUpperArm"],
  },
  {
    joint: "head",
    along: { from: "right_ear", to: "left_ear" },
    restAlong: "left",
    toward: { from: EARS_MIDDLE, to: CHEEKBONES_MIDDLE },
    restToward: "forward",
  },
  ...arm("left"),
  ...arm("right"),
  ...leg("left"),
  ...leg("right"),
];

const SOLES: ReadonlyArray<Joint> = ["leftFoot", "leftToes", "rightFoot", "rightToes"];

const ARMS: ReadonlyArray<readonly [shoulder: Joint, elbow: Joint, hand: Joint]> = [
  ["leftUpperArm", "leftLowerArm", "leftHand"],
  ["rightUpperArm", "rightLowerArm", "rightHand"],
];

export const BEND_TRUSTED_FROM = 0.2;

const DIRECTIONS: Readonly<Record<Direction, readonly [x: number, y: number, z: number]>> = {
  left: [1, 0, 0],
  up: [0, 1, 0],
  forward: [0, 0, 1],
  back: [0, 0, -1],
};

const NO_LENGTH = 1e-6;

interface BoundAim {
  readonly aim: Aim;
  readonly node: Object3D;
  readonly restAlong: Vector3;
  readonly restFrameInverse: Quaternion;
  readonly restOrientation: Quaternion;
}

interface BoundSole {
  readonly node: Object3D;
  readonly restHeight: number;
}

export interface BoundRig {
  readonly root: Object3D;
  readonly aims: ReadonlyArray<BoundAim>;
  readonly soles: ReadonlyArray<BoundSole>;
  readonly standsAt: number;
  readonly reach: Box3;
}

const basis = new Matrix4();

const side = new Vector3();

const normal = new Vector3();

const frameOf = (along: Vector3, toward: Vector3, into: Quaternion): number => {
  normal.crossVectors(along, toward);

  const bend = normal.length();

  normal.divideScalar(bend);
  side.crossVectors(along, normal);
  into.setFromRotationMatrix(basis.makeBasis(side, along, normal));

  return bend;
};

const depthOf = (node: Object3D): number => (node.parent === null ? 0 : depthOf(node.parent) + 1);

export const bindRig = (
  root: Object3D,
  rig: Rig,
): Result.Result<BoundRig, ReadonlyArray<string>> => {
  const found = JOINTS.map(
    (joint) =>
      [joint, root.getObjectByName(PropertyBinding.sanitizeNodeName(rig.joints[joint]))] as const,
  );

  const missing = found.flatMap(([joint, node]) => (node === undefined ? [rig.joints[joint]] : []));

  if (missing.length > 0) return Result.fail(missing);

  // SAFETY: JOINTS names every Joint once and none of their nodes is missing
  const nodes = Object.fromEntries(found) as Record<Joint, Object3D>;

  root.updateWorldMatrix(true, true);

  const rootInverse = root.getWorldQuaternion(new Quaternion()).invert();
  const restOf = (node: Object3D) => root.worldToLocal(node.getWorldPosition(new Vector3()));
  const restAt = (joint: Joint) => restOf(nodes[joint]);

  const restDirection = (heading: RestHeading) =>
    Predicate.isString(heading)
      ? new Vector3(...DIRECTIONS[heading])
      : restAt(heading[1]).sub(restAt(heading[0])).normalize();

  const aims = AIMS.map((aim): BoundAim => {
    const node = nodes[aim.joint];
    const restAlong = restDirection(aim.restAlong);
    const restFrame = new Quaternion();

    frameOf(restAlong, restDirection(aim.restToward), restFrame);

    return {
      aim,
      node,
      restAlong,
      restFrameInverse: restFrame.invert(),
      restOrientation: node.getWorldQuaternion(new Quaternion()).premultiply(rootInverse),
    };
  }).toSorted((first, second) => depthOf(first.node) - depthOf(second.node));

  const reach = new Box3();

  for (const [shoulder, elbow, hand] of ARMS) {
    const from = restAt(shoulder);
    const wrist = restAt(hand);
    const carried: Array<number> = [];

    nodes[hand].traverse((part) => carried.push(restOf(part).distanceTo(wrist)));

    const length =
      from.distanceTo(restAt(elbow)) + restAt(elbow).distanceTo(wrist) + Math.max(...carried);

    reach.expandByPoint(new Vector3(from.x - length, from.y, from.z));
    reach.expandByPoint(new Vector3(from.x + length, from.y + length, from.z));
  }

  return Result.succeed({
    root,
    aims,
    soles: SOLES.map((joint) => ({ node: nodes[joint], restHeight: restAt(joint).y })),
    standsAt: root.position.y,
    reach,
  });
};

const addSpot = (
  positions: PosePositions,
  spot: BodySpot,
  share: number,
  into: Vector3,
): Vector3 =>
  Predicate.isString(spot)
    ? into.addScaledVector(positions.at[spot], share)
    : addSpot(positions, spot[1], share / 2, addSpot(positions, spot[0], share / 2, into));

const isSeen = (positions: PosePositions, spot: BodySpot): boolean =>
  Predicate.isString(spot)
    ? positions.visibility[spot] >= FOLLOWED_FROM
    : isSeen(positions, spot[0]) && isSeen(positions, spot[1]);

const isFollowed = (positions: PosePositions, heading: Heading): boolean =>
  isSeen(positions, heading.from) && isSeen(positions, heading.to);

const pointsSomewhere = (positions: PosePositions, heading: Heading, into: Vector3): boolean => {
  addSpot(positions, heading.from, -1, addSpot(positions, heading.to, 1, into.set(0, 0, 0)));

  const length = into.length();

  into.divideScalar(length);

  return length > NO_LENGTH;
};

const along = new Vector3();

const toward = new Vector3();

const pointing = new Vector3();

const rootInverse = new Quaternion();

const parentOrientation = new Quaternion();

const live = new Quaternion();

const target = new Quaternion();

const turned = new Quaternion();

const swing = new Quaternion();

const bendOf = (positions: PosePositions, aim: Aim): number =>
  isFollowed(positions, aim.toward) && pointsSomewhere(positions, aim.toward, toward)
    ? frameOf(along, toward, live)
    : 0;

export const poseRig = (bound: BoundRig, positions: PosePositions): void => {
  bound.root.getWorldQuaternion(rootInverse).invert();

  for (const { aim, node, restAlong, restFrameInverse, restOrientation } of bound.aims) {
    const parent = node.parent;

    if (parent === null || !isFollowed(positions, aim.along)) continue;

    if (!pointsSomewhere(positions, aim.along, along)) continue;

    if (bendOf(positions, aim) >= BEND_TRUSTED_FROM) {
      target.copy(live).multiply(restFrameInverse).multiply(restOrientation);
    } else {
      node.getWorldQuaternion(target).premultiply(rootInverse);
      pointing
        .copy(restAlong)
        .applyQuaternion(turned.copy(restOrientation).invert())
        .applyQuaternion(target);
      target.premultiply(swing.setFromUnitVectors(pointing, along));
    }

    parent.getWorldQuaternion(parentOrientation).premultiply(rootInverse);
    node.quaternion.copy(parentOrientation.invert().multiply(target));
  }
};

const sole = new Vector3();

export const standOnGround = (bound: BoundRig): void => {
  const lowest = bound.soles.reduce(
    (clearance, { node, restHeight }) =>
      Math.min(clearance, bound.root.worldToLocal(node.getWorldPosition(sole)).y - restHeight),
    Number.POSITIVE_INFINITY,
  );

  bound.root.position.y = bound.standsAt - lowest;
};
