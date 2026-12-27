import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Gait = 'idle' | 'walk' | 'jog';

// Clip names as exported by Mesh2Motion.
const CLIPS: Record<Gait, string> = { idle: 'Idle A', walk: 'Walk', jog: 'Jog' };
const JUMP_CLIP = 'Jump 2';
const FADE = 0.2; // seconds

export interface Person {
  root: THREE.Group;
  setGait(gait: Gait): void;
  /** Plays the jump once; ignored while already in the air. */
  jump(): void;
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
  const action = (name: string) => {
    const clip = THREE.AnimationClip.findByName(gltf.animations, name);
    if (!clip) throw new Error(`Missing animation "${name}" in ${url}`);
    return mixer.clipAction(clip);
  };
  const actions = { idle: action(CLIPS.idle), walk: action(CLIPS.walk), jog: action(CLIPS.jog) };
  actions.walk.timeScale = 1.25; // the clip's natural pace is about 0.8 m/s

  const jumpAction = action(JUMP_CLIP).setLoop(THREE.LoopOnce, 1);
  jumpAction.clampWhenFinished = true; // hold the last frame while fading out

  let current: Gait = 'idle';
  let jumping = false;
  actions.idle.play();

  mixer.addEventListener('finished', (e) => {
    if (e.action !== jumpAction) return;
    jumping = false;
    actions[current].reset().play().crossFadeFrom(jumpAction, FADE, false);
  });

  return {
    root,
    setGait(gait) {
      if (gait === current) return;
      if (!jumping) actions[gait].reset().play().crossFadeFrom(actions[current], FADE, false);
      current = gait; // picked up on landing if mid-jump
    },
    jump() {
      if (jumping) return;
      jumping = true;
      jumpAction.reset().play().crossFadeFrom(actions[current], FADE, false);
    },
    update: (dt) => mixer.update(dt),
  };
}
