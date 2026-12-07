// node test-huesos.mjs : the animation reader against a real free pack (Quaternius, CC0) and a hand-made BVH
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const H = new Function(`${readFileSync(new URL('src/px/huesos.js', import.meta.url), 'utf8')}; return HUESOS;`)();
const glb = readFileSync(new URL('../../anim-dl/UAL1_Standard.glb', import.meta.url));
const src = H.leer(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), 'UAL1_Standard.glb');
const clip = (n) => H.traer(src, src.clips.find((c) => c.name === n));
const dir = (p, b, d) => H.rot(p.q[H.IX[b]], d), abajo = [0, -1, 0];

test('reads the bone names of the usual packs', () => {
  const casos = { 'mixamorig:LeftForeArm': 'antebI', 'mixamorig:LeftArm': 'brazoI', 'mixamorig:RightUpLeg': 'musloD', 'mixamorig:RightLeg': 'piernaD', 'mixamorig:LeftToeBase': 'dedosI', upperarm_l: 'brazoI', calf_r: 'piernaD', ball_l: 'dedosI', 'DEF-forearm.L': 'antebI', 'DEF-shin.R': 'piernaD', 'upperleg.r': 'musloD', LeftUpLeg: 'musloI', RightShoulder: 'claviD', lForeArm: 'antebI', pelvis: 'cadera', Hips: 'cadera', spine_02: 'columna', Spine1: 'columna', Head: 'cabeza', index_01_l: null, head_leaf: null, LeftHandIndex1: null, LHipJoint: null };
  for (const [k, v] of Object.entries(casos)) assert.equal(H.ranura(k), v, k);
});
test('a pack that is not a person says so', () => assert.throws(() => H.mapa([{ name: 'wheel', parent: -1 }]), /pessoa/));
test('an FBX says what to do with it', () => assert.throws(() => H.leer(new ArrayBuffer(4), 'walk.fbx'), /Blender/));

test('T pose: arms out, body straight, at leg height', () => {
  const p = H.pose(clip('A_TPose'), 0);
  for (const [b, d] of [['brazoI', [1, 0, 0]], ['antebI', [1, 0, 0]], ['brazoD', [-1, 0, 0]], ['musloI', abajo], ['piernaD', abajo]]) assert.ok(H.dot(dir(p, b, d), d) > 0.97, `${b} ${dir(p, b, d)}`);
  assert.ok(Math.abs(p.p[1] - 1) < 0.06, `hips at ${p.p[1]} legs`);
});
test('idle: arms down, head up, loop', () => {
  const c = clip('Idle_Loop'), p = H.pose(c, 0.3);
  assert.equal(c.lz, 1);
  assert.ok(dir(p, 'brazoI', [1, 0, 0])[1] < -0.8); assert.ok(dir(p, 'brazoD', [-1, 0, 0])[1] < -0.8);
  assert.ok(dir(p, 'cabeza', [0, 1, 0])[1] > 0.9); assert.ok(dir(p, 'cabeza', [0, 0, 1])[2] > 0.8, 'looks forward');
});
test('walk: legs alternate forward, the left foot lands at "paso"', () => {
  const c = clip('Walk_Loop'), a = H.pose(c, c.paso), b = H.pose(c, c.paso + 0.5);
  assert.equal(c.lz, 1);
  assert.ok(dir(a, 'musloI', abajo)[2] > 0.25 && dir(a, 'musloD', abajo)[2] < 0, 'left ahead');
  assert.ok(dir(b, 'musloD', abajo)[2] > 0.25 && dir(b, 'musloI', abajo)[2] < 0, 'right ahead');
  for (let k = 0; k < 1; k += 0.1) { const p = H.pose(c, k); assert.ok(Math.abs(dir(p, 'musloI', abajo)[0]) < 0.25, 'nothing swings sideways'); assert.ok(p.p[1] > 0.85 && p.p[1] < 1.1); }
});
test('sitting: thighs forward, shins down, hips low', () => {
  const p = H.pose(clip('Sitting_Idle_Loop'), 0.2);
  assert.ok(dir(p, 'musloI', abajo)[2] > 0.7, `${dir(p, 'musloI', abajo)}`); assert.ok(dir(p, 'piernaD', abajo)[1] < -0.6); assert.ok(p.p[1] < 0.75, `${p.p[1]}`);
});
test('a clip survives being packed', () => {
  const c = clip('Walk_Loop'), d = H.abre(JSON.parse(JSON.stringify(H.guarda(c))));
  assert.deepEqual([...d.q], [...c.q]); assert.deepEqual([...d.p], [...c.p]);
});
test('BVH: a raised left arm comes out raised', () => {
  const J = (n, off, kids = '') => `JOINT ${n}\n{\nOFFSET ${off}\nCHANNELS 3 Zrotation Xrotation Yrotation\n${kids || 'End Site\n{\nOFFSET 0 1 0\n}\n'}}\n`;
  const arm = (s, k) => J(`${s}Arm`, `${k * 5} 4 0`, J(`${s}ForeArm`, `${k * 10} 0 0`, J(`${s}Hand`, `${k * 9} 0 0`))), leg = (s, k) => J(`${s}UpLeg`, `${k * 3} 0 0`, J(`${s}Leg`, '0 -16 0', J(`${s}Foot`, '0 -15 0')));
  const t = `HIERARCHY\nROOT Hips\n{\nOFFSET 0 0 0\nCHANNELS 6 Xposition Yposition Zposition Zrotation Xrotation Yrotation\n${J('Spine', '0 8 0', J('Head', '0 12 0') + arm('Left', 1) + arm('Right', -1))}${leg('Left', 1)}${leg('Right', -1)}}\nMOTION\nFrames: 2\nFrame Time: 0.5\n`;
  const fila = (z) => [0, 33, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, z, ...new Array(40).fill(0)].slice(0, 6 + 14 * 3).join(' ');
  const s = H.leerBVH(`${t}${fila(0)}\n${fila(80)}\n`, 'brazo'), c = H.traer(s, s.clips[0]);
  assert.ok(dir(H.pose(c, 0), 'brazoI', [1, 0, 0])[0] > 0.99); assert.ok(dir(H.pose(c, 1), 'brazoI', [1, 0, 0])[1] > 0.9, `${dir(H.pose(c, 1), 'brazoI', [1, 0, 0])}`);
  assert.ok(Math.abs(H.pose(c, 0).p[1] - 33 / 31) < 0.1, `hips ${H.pose(c, 0).p[1]}`);
});
