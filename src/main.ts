import * as THREE from 'three';
import { cameraRelative, HALF_SIZE, JOG_SPEED, step, WALK_SPEED, type Walker } from './movement';
import { loadPerson, type Person } from './person';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfdcff);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
const CAMERA_DISTANCE = 4.8;
const CAMERA_HEIGHT = 2.8;
const DRAG_SENSITIVITY = 0.008; // radians per pixel
let cameraYaw = 0; // 0 looks along -Z

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(HALF_SIZE * 2, HALF_SIZE * 2),
  new THREE.MeshStandardMaterial({ color: 0x8fb573 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(HALF_SIZE * 2, HALF_SIZE * 2, 0x557744, 0x6f9658);
grid.position.y = 0.01;
scene.add(grid);

scene.add(new THREE.HemisphereLight(0xffffff, 0x556644, 1.5));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(8, 16, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 });
scene.add(sun);

const help = document.getElementById('help')!;
let person: Person | undefined;
loadPerson(`${import.meta.env.BASE_URL}models/mannequin.glb`).then(
  (loaded) => {
    person = loaded;
    scene.add(person.root);
    help.textContent = 'WASD or arrow keys to walk, hold Shift to jog, Space to jump, drag to look around';
  },
  (error: unknown) => {
    help.textContent = 'The character could not be loaded.';
    console.error(error);
  },
);

const keys = new Set<string>();
window.addEventListener('keydown', (e) => {
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (e.code === 'Space' && !e.repeat) person?.jump();
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear()); // avoids stuck keys after alt-tab

// Dragging with the left or right button orbits the camera: drag left and it moves left.
const canvas = renderer.domElement;
canvas.style.cursor = 'grab';
canvas.style.touchAction = 'none';
let drag: { pointerId: number; x: number } | undefined;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.button !== 2) return;
  drag = { pointerId: e.pointerId, x: e.clientX };
  canvas.setPointerCapture(e.pointerId);
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== drag?.pointerId) return;
  cameraYaw += (e.clientX - drag.x) * DRAG_SENSITIVITY;
  drag.x = e.clientX;
});
// Fires on release and on cancel, so a drag can never get stuck.
canvas.addEventListener('lostpointercapture', () => {
  drag = undefined;
  canvas.style.cursor = 'grab';
});

// A context menu would swallow keyup events and leave a key stuck down.
window.addEventListener('contextmenu', (e) => {
  e.preventDefault(); // no menu, so keyup events keep arriving
});

const axis = (negative: string[], positive: string[]) =>
  Number(positive.some((k) => keys.has(k))) - Number(negative.some((k) => keys.has(k)));

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

let walker: Walker = { x: 0, z: 0, heading: 0 };
const timer = new THREE.Timer();
timer.connect(document);

renderer.setAnimationLoop((time) => {
  timer.update(time);
  const dt = Math.min(timer.getDelta(), 0.1); // cap large jumps after a stall
  const input = {
    x: axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']),
    z: axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']),
  };
  if (person) {
    const jogging = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const next = step(walker, cameraRelative(input, cameraYaw), dt, jogging ? JOG_SPEED : WALK_SPEED);
    const moving = next.x !== walker.x || next.z !== walker.z;
    walker = next;
    person.root.position.set(walker.x, 0, walker.z);
    person.root.rotation.y = walker.heading;
    person.setGait(!moving ? 'idle' : jogging ? 'jog' : 'walk');
    person.update(dt);
  }

  camera.position.set(
    walker.x + Math.sin(cameraYaw) * CAMERA_DISTANCE,
    CAMERA_HEIGHT,
    walker.z + Math.cos(cameraYaw) * CAMERA_DISTANCE,
  );
  camera.lookAt(walker.x, 1, walker.z);
  renderer.render(scene, camera);
});
