import * as THREE from 'three';

export interface Person {
  root: THREE.Group;
  /** phase advances while walking; amplitude 0 is standing still. */
  pose(phase: number, amplitude: number): void;
}

export function createPerson(): Person {
  const root = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: 0x2f6fdb });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x333844 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xe0ac85 });

  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, y: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = y;
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // A limb pivots at its top (hip or shoulder), so the mesh hangs below the group.
  const limb = (x: number, y: number, length: number, material: THREE.Material) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    add(pivot, new THREE.BoxGeometry(0.18, length, 0.18), material, -length / 2);
    root.add(pivot);
    return pivot;
  };

  add(root, new THREE.BoxGeometry(0.5, 0.65, 0.28), shirt, 1.12);
  add(root, new THREE.SphereGeometry(0.2, 24, 16), skin, 1.68);
  add(root, new THREE.BoxGeometry(0.07, 0.07, 0.07), skin, 1.66).position.z = 0.21; // nose shows facing

  const legs = [limb(-0.13, 0.8, 0.8, trousers), limb(0.13, 0.8, 0.8, trousers)];
  const arms = [limb(-0.35, 1.42, 0.62, shirt), limb(0.35, 1.42, 0.62, shirt)];

  return {
    root,
    pose(phase, amplitude) {
      const swing = Math.sin(phase) * 0.6 * amplitude;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      arms[0].rotation.x = -swing;
      arms[1].rotation.x = swing;
    },
  };
}
