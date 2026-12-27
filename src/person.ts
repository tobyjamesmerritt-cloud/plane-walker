import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Gait = 'idle' | 'walk' | 'jog';

// Clip names as exported by Mesh2Motion.
const CLIPS: Record<Gait, string> = { idle: 'Idle A', walk: 'Walk', jog: 'Jog' };
const FADE = 0.2; // seconds

export interface Person {
  root: THREE.Group;
  setGait(gait: Gait): void;
  update(dt: number): void;
}

export async function loadPerson(url: string): Promise<Person> {
  const gltf = await new GLTFLoader().loadAsync(url);
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.frustumCulled = false; // skinned bounds do not follow the animation
    }
  });

  const root = new THREE.Group();
  root.add(gltf.scene);

  const mixer = new THREE.AnimationMixer(gltf.scene);
  const action = (gait: Gait) => {
    const clip = THREE.AnimationClip.findByName(gltf.animations, CLIPS[gait]);
    if (!clip) throw new Error(`Missing animation "${CLIPS[gait]}" in ${url}`);
    return mixer.clipAction(clip);
  };
  const actions = { idle: action('idle'), walk: action('walk'), jog: action('jog') };
  actions.walk.timeScale = 1.25; // the clip's natural pace is about 0.8 m/s

  let current: Gait = 'idle';
  actions.idle.play();

  return {
    root,
    setGait(gait) {
      if (gait === current) return;
      actions[gait].reset().play().crossFadeFrom(actions[current], FADE, false);
      current = gait;
    },
    update: (dt) => mixer.update(dt),
  };
}
