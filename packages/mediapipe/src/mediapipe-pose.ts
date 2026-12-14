import type { PoseLandmarkerResult } from "@mediapipe/tasks-vision";
import type { PictureTurn } from "@mimic-os/client-runtime/capture";
import type { Landmark } from "@mimic-os/domain/capture/landmark";
import type { Pose } from "@mimic-os/domain/capture/pose";
import { Option } from "effect";

export type PoseLandmarks = Pick<PoseLandmarkerResult, "landmarks" | "worldLandmarks">;

type ImageLandmarks = PoseLandmarks["landmarks"][number];

type WorldLandmarks = PoseLandmarks["worldLandmarks"][number];

const NOT_REPORTED: Landmark = {
  image: { x: 0, y: 0 },
  world: { x: 0, y: 0, z: 0 },
  visibility: 0,
};

const landmarkAt = (
  image: ImageLandmarks,
  world: WorldLandmarks,
  index: number,
  turn: PictureTurn,
): Landmark => {
  const inPicture = image[index];
  const inSpace = world[index];

  if (inPicture === undefined || inSpace === undefined) return NOT_REPORTED;

  return {
    image: turn.imagePoint({ x: inPicture.x, y: inPicture.y }),
    world: turn.worldPoint({ x: inSpace.x, y: inSpace.y, z: inSpace.z }),
    visibility: Math.min(1, Math.max(0, inPicture.visibility)),
  };
};

export const poseFromResult = (result: PoseLandmarks, turn: PictureTurn): Option.Option<Pose> => {
  const image = result.landmarks[0];
  const world = result.worldLandmarks[0];

  if (image === undefined || world === undefined) return Option.none();

  const at = (index: number) => landmarkAt(image, world, index, turn);

  return Option.some({
    landmarks: {
      nose: at(0),
      left_eye_inner: at(1),
      left_eye: at(2),
      left_eye_outer: at(3),
      right_eye_inner: at(4),
      right_eye: at(5),
      right_eye_outer: at(6),
      left_ear: at(7),
      right_ear: at(8),
      mouth_left: at(9),
      mouth_right: at(10),
      left_shoulder: at(11),
      right_shoulder: at(12),
      left_elbow: at(13),
      right_elbow: at(14),
      left_wrist: at(15),
      right_wrist: at(16),
      left_pinky: at(17),
      right_pinky: at(18),
      left_index: at(19),
      right_index: at(20),
      left_thumb: at(21),
      right_thumb: at(22),
      left_hip: at(23),
      right_hip: at(24),
      left_knee: at(25),
      right_knee: at(26),
      left_ankle: at(27),
      right_ankle: at(28),
      left_heel: at(29),
      right_heel: at(30),
      left_foot_index: at(31),
      right_foot_index: at(32),
    },
  });
};
