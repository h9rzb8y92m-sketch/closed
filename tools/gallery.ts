import * as THREE from 'three';
import { F } from '../src/graphics/MeshFactory';
import { mesh } from '../src/graphics/Shape';
import { Hero, HATS } from '../src/graphics/Hero';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(1600, 1000); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; document.body.append(r.domElement);
const sc = new THREE.Scene(); sc.background = new THREE.Color(0x8fcfd0);
const cam = new THREE.PerspectiveCamera(30, 1.6, 0.1, 200);
sc.add(new THREE.HemisphereLight(0xffffff, 0xb0a090, 1.7)); const d = new THREE.DirectionalLight(0xfff1d6, 2.3); d.position.set(-14, 26, 12); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const sc2 = d.shadow.camera as THREE.OrthographicCamera; sc2.left = -26; sc2.right = 26; sc2.top = 20; sc2.bottom = -20; sc.add(d);
const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshLambertMaterial({ color: 0xf3e6c8 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl);
const page = new URLSearchParams(location.search).get('p') ?? '0';
const keys = Object.keys(F) as (keyof typeof F)[];
const skip = ['roll', 'tunnelHalf', 'truck', 'crosswalk'];
if (page === 'icon') {
  sc.remove(fl); sc.background = new THREE.Color(0xffc93a); r.setSize(1024, 1024); cam.aspect = 1; cam.fov = 26; const H = new Hero(); for (let k = 0; k < 7; k++) H.animate(1 / 60, 'run', 1); H.animate(1 / 60, 'air', 0); H.root.position.set(0.05, -0.02, 1.1); H.root.rotation.y = 0.12; sc.add(H.root);
  const s1 = mesh(F.shelf(2.6, 3.4, 0.7, 0xe5383b, 6)); s1.position.set(0.1, -0.5, -1.1); s1.rotation.set(0.42, 0.05, 0.16); sc.add(s1); cam.position.set(0, 1.9, 7.6); cam.lookAt(0, 0.98, 0); d.position.set(-6, 9, 8);
} else if (page === 'hero') {
  cam.fov = 22;
  const hats = ['', ...HATS.map((h) => h.id)]; const poses = ['run', 'air', 'celebrate', 'attack', 'tumble', 'sleep', 'climb', 'read', 'run'] as const;
  hats.forEach((h, i) => { const H = new Hero(); H.setHat(h); H.root.position.set((i - 4) * 1.5, 0, 0); H.root.rotation.y = 0.15; for (let k = 0; k < 40; k++) H.animate(1 / 60, 'run', 0); sc.add(H.root);
    const J = new Hero(); J.setHat(h); J.root.position.set((i - 4) * 1.5, 0, 3); J.root.rotation.y = 0.5; for (let k = 0; k < 40 + i; k++) J.animate(1 / 60, poses[i], poses[i] === 'run' ? 1 : 0, 0.5); if (i === 3) J.setTool((F as any).brugola()); sc.add(J.root);
    const K = new Hero(); K.setHat(h); K.root.position.set((i - 4) * 1.5, 0, -2.6); K.root.rotation.y = 2.6; K.animate(1 / 60, 'run', 0); sc.add(K.root); });
  cam.position.set(0, 9, 24); cam.lookAt(0, 0.9, 0.2);
} else {
  const p = +page, per = 32, ks = keys.filter((k) => !skip.includes(k)).slice(p * per, (p + 1) * per);
  if (p === 9) { const T = [F.truck(), F.roll(), F.tunnelHalf(1.15, 5, undefined, true), F.tunnelHalf(1.15, 5, undefined, false)]; T.forEach((g, i) => { const m = mesh(g); m.position.set(-9 + i * 6, i === 1 ? 0.8 : 0, 0); if (i === 1) m.rotation.z = Math.PI / 2; sc.add(m); }); }
  ks.forEach((k, i) => { const m = mesh((F[k] as any)()); m.position.set(((i % 8) - 3.5) * 3.4, ['pendant', 'pouf', 'beachBall', 'cardBall', 'coconut', 'cactus'].includes(k) ? (k === 'cactus' ? 0 : 1) : 0, (Math.floor(i / 8) - 1.5) * 4.4); m.rotation.y = 0.3; sc.add(m); });
  cam.position.set(0, 26, 27); cam.lookAt(0, 0, 0.5);
}
cam.updateProjectionMatrix(); r.render(sc, cam); (window as any).done = true;
