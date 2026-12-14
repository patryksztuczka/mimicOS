import { Group, Matrix4, Mesh, PropertyBinding, Texture } from "three";
import type { Material, Object3D } from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";

import type { Rig } from "./rig.ts";

const HALF_TURN = new Matrix4().makeRotationY(Math.PI);

export const castFigure = (model: Object3D, rig: Rig): Object3D => {
  const cast = clone(model);

  for (const name of rig.hidden) {
    cast.getObjectByName(PropertyBinding.sanitizeNodeName(name))?.removeFromParent();
  }

  if (rig.faces === "back") cast.applyMatrix4(HALF_TURN);

  return new Group().add(cast);
};

const freeMaterial = (material: Material): void => {
  for (const value of Object.values(material)) {
    if (value instanceof Texture) value.dispose();
  }

  material.dispose();
};

export const freeModel = (model: Object3D): void => {
  model.traverse((part) => {
    if (!(part instanceof Mesh)) return;

    part.geometry.dispose();

    for (const material of [part.material].flat()) freeMaterial(material);
  });
};
