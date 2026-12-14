import { Mesh, PropertyBinding, Texture } from "three";
import type { Material, Object3D } from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";

export const castFigure = (model: Object3D, hidden: ReadonlyArray<string>): Object3D => {
  const figure = clone(model);

  for (const name of hidden) {
    figure.getObjectByName(PropertyBinding.sanitizeNodeName(name))?.removeFromParent();
  }

  return figure;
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
