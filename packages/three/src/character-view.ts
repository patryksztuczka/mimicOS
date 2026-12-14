import {
  Box3,
  CircleGeometry,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Object3D } from "three";

export interface CharacterView {
  readonly redraw: () => void;
  readonly close: () => void;
}

const FIELD_OF_VIEW_DEGREES = 30;

const HALF_TURN_DEGREES = 180;

const NEAREST = 0.1;

const FARTHEST = 100;

const ROOM_AROUND = 1.15;

const LOOK_DOWN = 0.12;

const SHARPEST_PIXEL_RATIO = 2;

const SKY_COLOR = 0xffffff;

const FLOOR_COLOR = 0x8a8f98;

const SKY_STRENGTH = 2.2;

const SUN_STRENGTH = 2.4;

const GROUND_COLOR = 0x000000;

const GROUND_OPACITY = 0.12;

const GROUND_SEGMENTS = 64;

const GROUND_PER_HEIGHT = 0.3;

const QUARTER_TURN = Math.PI / 2;

const lights = (): ReadonlyArray<Object3D> => {
  const sun = new DirectionalLight(SKY_COLOR, SUN_STRENGTH);

  sun.position.set(1, 2, 3);

  return [new HemisphereLight(SKY_COLOR, FLOOR_COLOR, SKY_STRENGTH), sun];
};

const groundUnder = (body: Box3): Mesh<CircleGeometry, MeshBasicMaterial> => {
  const ground = new Mesh(
    new CircleGeometry((body.max.y - body.min.y) * GROUND_PER_HEIGHT, GROUND_SEGMENTS),
    new MeshBasicMaterial({ color: GROUND_COLOR, transparent: true, opacity: GROUND_OPACITY }),
  );

  ground.rotation.x = -QUARTER_TURN;

  return ground;
};

const frame = (camera: PerspectiveCamera, space: Box3, aspect: number): void => {
  const size = space.getSize(new Vector3());
  const middle = space.getCenter(new Vector3());
  const slope = Math.tan((FIELD_OF_VIEW_DEGREES * Math.PI) / HALF_TURN_DEGREES / 2);
  const away = (Math.max(size.y, size.x / aspect) * ROOM_AROUND) / 2 / slope + size.z / 2;

  camera.aspect = aspect;
  camera.position.set(middle.x, middle.y + away * LOOK_DOWN, middle.z + away);
  camera.lookAt(middle);
  camera.updateProjectionMatrix();
};

export const openView = (
  canvas: HTMLCanvasElement,
  figure: Object3D,
  reach: Box3,
): CharacterView => {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD_OF_VIEW_DEGREES, 1, NEAREST, FARTHEST);

  // VENDOR: three.js measures a SkinnedMesh through its bind matrix, which only
  // updateMatrixWorld refreshes. After updateWorldMatrix a mesh under a scaled or
  // turned parent measures as if that parent were applied twice.
  figure.updateMatrixWorld(true);

  const body = new Box3().setFromObject(figure);
  const ground = groundUnder(body);
  const space = body.clone().union(reach);
  const drawn = new Vector2();

  scene.add(figure, ground, ...lights());
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio, SHARPEST_PIXEL_RATIO));

  const redraw = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (width === 0 || height === 0) return;

    if (drawn.width !== width || drawn.height !== height) {
      renderer.setSize(width, height, false);
      drawn.set(width, height);
    }

    frame(camera, space, width / height);
    renderer.render(scene, camera);
  };

  const resized = new ResizeObserver(redraw);

  resized.observe(canvas);
  redraw();

  return {
    redraw,
    close: () => {
      resized.disconnect();
      scene.remove(figure);
      ground.geometry.dispose();
      ground.material.dispose();
      renderer.dispose();

      if (!canvas.isConnected) renderer.forceContextLoss();
    },
  };
};
