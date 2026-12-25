import * as THREE from 'three';

// Plan [x, height, y] to world: x east, up, and north away from the viewer.
export const W = ([x, h, y]) => [x - 5, h, 5 - y];
export const V = p => new THREE.Vector3(...W(p));
export const UP = new THREE.Vector3(0, 1, 0);
