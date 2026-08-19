import * as THREE from 'three';

const LAMBERT = (c) => new THREE.MeshLambertMaterial({ color: c });

export function makeCharacter(opts = {}) {
  const c = Object.assign({
    skin: 0xf2c9a0,
    torso: 0xdfe8e2,
    pants: 0x6a7d86,
    hair: 0x4a3a32,
    trim: 0xffffff
  }, opts);

  const group = new THREE.Group();
  const parts = {};

  parts.torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.66, 0.32), LAMBERT(c.torso));
  parts.torso.position.y = 1.22;
  group.add(parts.torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.34), LAMBERT(c.trim));
  belt.position.y = 0.94;
  group.add(belt);

  parts.head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), LAMBERT(c.skin));
  parts.head.position.y = 1.84;
  group.add(parts.head);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.44), LAMBERT(c.hair));
  hair.position.y = 2.06;
  group.add(hair);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.02), LAMBERT(0x22333a));
  eyeL.position.set(-0.09, 1.86, 0.21);
  group.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  group.add(eyeR);

  parts.armL = new THREE.Group();
  parts.armL.position.set(-0.38, 1.54, 0);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.62, 0.21), LAMBERT(c.torso));
  armL.position.y = -0.31;
  parts.armL.add(armL);
  group.add(parts.armL);

  parts.armR = new THREE.Group();
  parts.armR.position.set(0.38, 1.54, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.62, 0.21), LAMBERT(c.torso));
  armR.position.y = -0.31;
  parts.armR.add(armR);
  group.add(parts.armR);

  parts.legL = new THREE.Group();
  parts.legL.position.set(-0.16, 0.94, 0);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.94, 0.23), LAMBERT(c.pants));
  legL.position.y = -0.47;
  parts.legL.add(legL);
  group.add(parts.legL);

  parts.legR = new THREE.Group();
  parts.legR.position.set(0.16, 0.94, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.94, 0.23), LAMBERT(c.pants));
  legR.position.y = -0.47;
  parts.legR.add(legR);
  group.add(parts.legR);

  const anim = { phase: 0, speed: 0 };

  const animate = (dt, speed, elapsed, walking, flying = false, swimming = false) => {
    anim.speed = speed;
    if (walking && speed > 0.3) {
      anim.phase += dt * speed * 4.2;
      const s = Math.sin(anim.phase);
      const s2 = Math.sin(anim.phase + Math.PI);
      parts.armL.rotation.x = s * 0.75;
      parts.armR.rotation.x = s2 * 0.75;
      parts.legL.rotation.x = s2 * 0.7;
      parts.legR.rotation.x = s * 0.7;
      parts.armL.rotation.z = 0;
      parts.armR.rotation.z = 0;
      group.position.y = Math.abs(Math.sin(anim.phase)) * 0.08;
    } else if (flying) {
      anim.phase += dt * 3.2;
      const s = Math.sin(anim.phase);
      parts.armL.rotation.z = -1.35;
      parts.armR.rotation.z = 1.35;
      parts.armL.rotation.x = -0.35 + s * 0.12;
      parts.armR.rotation.x = -0.35 - s * 0.12;
      parts.legL.rotation.x = s * 0.12;
      parts.legR.rotation.x = -s * 0.12;
      group.position.y = Math.abs(Math.sin(anim.phase * 0.8)) * 0.04;
    } else if (swimming) {
      anim.phase += dt * 7;
      const s = Math.sin(anim.phase);
      parts.armL.rotation.x = -1.2 + s * 0.5;
      parts.armR.rotation.x = -1.2 - s * 0.5;
      parts.armL.rotation.z = -0.4;
      parts.armR.rotation.z = 0.4;
      parts.legL.rotation.x = -s * 0.8;
      parts.legR.rotation.x = s * 0.8;
      group.position.y = Math.abs(s) * 0.06;
    } else {
      const b = Math.sin(elapsed * 2.1) * 0.012;
      parts.armL.rotation.x = b;
      parts.armR.rotation.x = -b;
      parts.armL.rotation.z = 0;
      parts.armR.rotation.z = 0;
      parts.legL.rotation.x = 0;
      parts.legR.rotation.x = 0;
      group.position.y = Math.abs(Math.sin(elapsed * 1.6)) * 0.01;
    }
  };

  return { group, parts, animate, anim };
}
