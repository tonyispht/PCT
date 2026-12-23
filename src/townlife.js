// Town life and trouble: drinks in town (and the funny trouble they cause back on the trail), rides up the trail, and the rescue helicopter.
import * as THREE from 'three';

/* ---------- drinks ---------- */
// [id, label, drinks, $, line]
export const DRINKS = [
  ['beer', '🍺 A local craft beer', 1, 6, 'A cold pint of something hoppy with a mountain on the label.'],
  ['pitcher', '🍻 Split a pitcher with other hikers', 2.5, 12, 'A pitcher, four glasses, and a long argument about the best campsite so far.'],
  ['moonshine', '🥃 A shot of the local whiskey', 1.5, 8, 'It tastes like a campfire somebody put out with a boot.'],
  ['wine', '🍷 Boxed wine on the porch', 1, 4, 'Somebody brought a box of wine to the porch. It is technically wine.'],
  ['soda', '🥤 Root beer (no alcohol)', 0, 3, 'A frosty root beer. Your liver sends a thank-you card.']
];
export function buzzWord(b) {
  return b < 0.5 ? 'sober' : b < 2 ? 'relaxed' : b < 3.5 ? 'buzzed' : b < 5 ? 'tipsy and very friendly' : b < 7 ? 'properly drunk' : 'absolutely sloshed';
}
export const BAR_LINE = [
  'The bartender has heard every trail story there is, and laughs at yours anyway.',
  'A man at the next stool insists the next pass is "basically flat".',
  'Someone starts a chant about the hundred-mile mark. Everyone joins in.',
  'A local asks if you are "one of those walkers". You are.'
];
// funny trouble on the trail while you are still buzzed. [text, effect(S, real) -> optional extra]
export const STUMBLES = [
  ['You saluted a tree you were sure was a ranger.', () => {}],
  ['Tripped over the only rock for a mile. Your dignity took most of the damage.', (S, real) => { if (real) S.energy = Math.max(0, S.energy - 5); }],
  ['You serenaded a marmot with a power ballad. It was not impressed.', () => 'time'],
  ['Lost a sock. Nobody knows how. It was on your foot.', (S, real) => { if (real) S.blisters = Math.min(100, S.blisters + 6); }],
  ['Stopped to tell a boulder about your feelings. It was a good listener.', () => 'time'],
  ['You followed a cow path because it looked so sure of itself.', () => 'wander'],
  ['Tried to high-five a passing hiker. Missed. Both of you pretended it did not happen.', () => {}],
  ['Your snacks are gone. There are wrappers in every pocket. A mystery.', (S, real) => { if (real) S.food = Math.max(0, S.food - 0.4); }],
  ['You named every stick on the trail Steve.', () => {}],
  ['Hiccups. For a whole mile.', (S, real) => { if (real) S.energy = Math.max(0, S.energy - 2); }],
  ['You hugged a trail sign. It said nothing, which felt like a yes.', () => {}],
  ['Your trail name is now "Wobbles". You did not choose it.', () => {}]
];
export const HANGOVER = [
  ['Hangover', 'every bird in the valley is screaming, personally, at you'],
  ['Hangover', 'the sun is too bright and it is taking it personally'],
  ['Hangover', 'you swear off whiskey forever. Again.'],
  ['Hangover', 'water. You need all the water.']
];

/* ---------- skipping ahead by car ---------- */
export const PURIST = [
  '“Saw you hop out of a car at the road. No judgement. Okay, a little judgement.”',
  '“Hike your own hike, man. Even if your hike has cup holders.”',
  '“Did you see the view from the ridge back there? Oh. Right.”',
  '“Skippers sleep better. That is just science.”'
];

export function helicopter() {
  const g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.45, metalness: 0.2 }), white = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.6 }), glass = new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.8 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), red); body.scale.set(1.25, 1.15, 2.6); g.add(body);
  const stripe = new THREE.Mesh(new THREE.SphereGeometry(1.01, 20, 6, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.12), white); stripe.scale.copy(body.scale); g.add(stripe);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass); nose.scale.set(1.1, 0.95, 1.4); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.15, 1.5); g.add(nose);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 5, 10), red); boom.rotation.x = Math.PI / 2; boom.position.set(0, 0.35, -4.4); g.add(boom);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.9), white); fin.position.set(0, 1.0, -6.8); fin.rotation.x = -0.3; g.add(fin);
  const tail = new THREE.Group(); tail.position.set(0.18, 1.1, -6.9);
  for (const a of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.1, 0.1), dark); b.rotation.x = a; tail.add(b); }
  g.add(tail);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.6, 8), dark); mast.position.y = 1.35; g.add(mast);
  const rotor = new THREE.Group(); rotor.position.y = 1.68;
  for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.04, 0.32), dark); b.rotation.y = k * Math.PI / 2; rotor.add(b); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(5.6, 32), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  blur.rotation.x = -Math.PI / 2; rotor.add(blur); g.add(rotor);
  for (const x of [-1, 1]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 8), dark); skid.rotation.x = Math.PI / 2; skid.position.set(x * 1.05, -1.35, 0.2); g.add(skid);
    for (const z of [-0.7, 1.0]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), dark); s.position.set(x * 0.98, -1.1, z); s.rotation.z = x * 0.3; g.add(s); }
  }
  const lamp = new THREE.SpotLight(0xffffff, 0, 60, 0.5, 0.5, 1); lamp.position.set(0, -1.1, 1.5); lamp.target.position.set(0, -20, 2); g.add(lamp, lamp.target);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 })); beacon.position.set(0, 1.25, -1.6); g.add(beacon);
  // the hoist line and a rescuer on a litter
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 5), dark); line.position.set(1.3, -1, 0.4); g.add(line);
  const litter = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 2.0), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.7 })); g.add(litter);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return {
    group: g, rotor, tail, lamp, beacon, line, litter,
    hoist(len) { line.scale.y = Math.max(0.01, len); line.position.y = -1.3 - len / 2; litter.position.set(1.3, -1.4 - len, 0.4); litter.visible = len > 0.3; },
    spin(dt, t, night) { rotor.rotation.y += dt * 28; tail.rotation.x += dt * 40; beacon.visible = Math.sin(t * 9) > 0; lamp.intensity = night > 0.3 ? 250 : 0; },
    dispose() { g.removeFromParent(); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  };
}
export const RESCUE = {
  challenge: [
    'A broken wrist, a lot of bruises and a very long talk with a nurse about watching where you step.',
    'A sprained ankle and two cracked ribs. The doctor says walk, slowly, when it stops hurting to breathe.',
    'A twisted knee and a cut that needed stitches. The search and rescue crew sign your cast.'
  ],
  peaceful: [
    'Nothing broken, just bruises and a story you will be telling for years.',
    'A sore shoulder and a lot of embarrassment. The crew were very kind about it.'
  ]
};
