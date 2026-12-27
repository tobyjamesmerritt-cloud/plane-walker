import * as THREE from 'three';
import { HALF_SIZE, step, type Walker } from './movement';
import { createPerson } from './person';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfdcff);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
const cameraOffset = new THREE.Vector3(0, 4, 7);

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

const person = createPerson();
scene.add(person.root);

const keys = new Set<string>();
window.addEventListener('keydown', (e) => {
  if (e.code.startsWith('Arrow')) e.preventDefault();
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear()); // avoids stuck keys after alt-tab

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
let phase = 0;
const timer = new THREE.Timer();
timer.connect(document);

renderer.setAnimationLoop((time) => {
  timer.update(time);
  const dt = Math.min(timer.getDelta(), 0.1); // cap large jumps after a stall
  const input = {
    x: axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']),
    z: axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']),
  };
  const next = step(walker, input, dt);
  const moving = next.x !== walker.x || next.z !== walker.z;
  walker = next;
  if (moving) phase += dt * 10;

  person.root.position.set(walker.x, 0, walker.z);
  person.root.rotation.y = walker.heading;
  person.pose(phase, moving ? 1 : 0);

  camera.position.copy(person.root.position).add(cameraOffset);
  camera.lookAt(walker.x, 1, walker.z);
  renderer.render(scene, camera);
});
