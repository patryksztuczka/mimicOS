import { BODY_POINTS, BONES } from "@mimic-os/domain/capture/body-point";
import type { Pose } from "@mimic-os/domain/capture/pose";
import { Option } from "effect";

export type Pen = Pick<
  CanvasRenderingContext2D,
  | "clearRect"
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "arc"
  | "stroke"
  | "fill"
  | "strokeStyle"
  | "fillStyle"
  | "lineWidth"
  | "lineCap"
>;

export interface PictureSize {
  readonly width: number;
  readonly height: number;
}

export const VISIBLE_FROM = 0.5;

const BONE_COLOR = "#ffffff";

const BODY_POINT_COLOR = "#ef8a2f";

const BONE_WIDTH_RATIO = 0.006;

const BODY_POINT_RADIUS_RATIO = 0.008;

const FULL_TURN = Math.PI * 2;

export const drawSkeleton = (pen: Pen, pose: Option.Option<Pose>, size: PictureSize): void => {
  pen.clearRect(0, 0, size.width, size.height);

  if (Option.isNone(pose)) return;

  const { landmarks } = pose.value;

  pen.lineWidth = size.width * BONE_WIDTH_RATIO;
  pen.lineCap = "round";
  pen.strokeStyle = BONE_COLOR;
  pen.beginPath();

  for (const [from, to] of BONES) {
    const start = landmarks[from];
    const end = landmarks[to];

    if (start.visibility < VISIBLE_FROM || end.visibility < VISIBLE_FROM) continue;

    pen.moveTo(start.image.x * size.width, start.image.y * size.height);
    pen.lineTo(end.image.x * size.width, end.image.y * size.height);
  }

  pen.stroke();
  pen.fillStyle = BODY_POINT_COLOR;

  for (const point of BODY_POINTS) {
    const landmark = landmarks[point];

    if (landmark.visibility < VISIBLE_FROM) continue;

    pen.beginPath();
    pen.arc(
      landmark.image.x * size.width,
      landmark.image.y * size.height,
      size.width * BODY_POINT_RADIUS_RATIO,
      0,
      FULL_TURN,
    );
    pen.fill();
  }
};
