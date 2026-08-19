import * as THREE from 'three';

export class Spaceport {
  constructor(scene, collision, reg, opts = {}) {
    this.scene = scene;
    this.collision = collision;
    this.reg = reg;
    this.opts = opts;
    this.ships = [];
  }

  build() {
    const x = 0, z = 3400;
    const mat = new THREE.MeshStandardMaterial({ color: 0x9aa6a8, roughness: 0.5, metalness: 0.5 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3a4448, roughness: 0.7, metalness: 0.3 });

    this.pad = new THREE.Mesh(new THREE.CylinderGeometry(330, 340, 2.5, 32), mat);
    this.pad.position.set(x, 1.25, z);
    this.scene.add(this.pad);
    this.collision.addBox(
      new THREE.Vector3(x - 340, 0, z - 340),
      new THREE.Vector3(x + 340, 2.5, z + 340),
      false, 'spaceport'
    );

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.6;
      const px = x + Math.cos(a) * 230;
      const pz = z + Math.sin(a) * 230;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(55, 60, 1.6, 20), dark);
      pad.position.set(px, 1.3, pz);
      this.scene.add(pad);
      const ring = new THREE.Mesh(new THREE.RingGeometry(48, 55, 24), new THREE.MeshBasicMaterial({
        color: 0x9ff0d0, transparent: true, opacity: 0.5, toneMapped: false
      }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(px, 2.2, pz);
      this.scene.add(ring);
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(8, 10, 14, 8), mat);
      holder.position.set(px, 8, pz);
      this.scene.add(holder);
    }

    const hangarPos = [[-300, 50], [300, 50], [-300, -40], [300, -40]];
    for (const [hx, hz] of hangarPos) {
      const hang = new THREE.Mesh(new THREE.BoxGeometry(90, 34, 60), dark);
      hang.position.set(x + hx, 17, z + hz);
      this.scene.add(hang);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(44, 44, 60, 4, 1, false, 0, Math.PI), mat);
      roof.position.set(x + hx, 36, z + hz);
      roof.rotation.z = Math.PI / 2;
      this.scene.add(roof);
      this.collision.addBox(
        new THREE.Vector3(x + hx - 45, 0, z + hz - 30),
        new THREE.Vector3(x + hx + 45, 36, z + hz + 30),
        false, 'hangar'
      );
    }

    this.tower = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(8, 12, 70, 8), mat);
    shaft.position.y = 35;
    this.tower.add(shaft);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 8, 12), dark);
    cap.position.y = 74;
    this.tower.add(cap);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), new THREE.MeshBasicMaterial({
      color: 0x9ff0d0, transparent: true, opacity: 0.9, toneMapped: false
    }));
    beacon.position.y = 80;
    this.tower.add(beacon);
    this.tower.position.set(x, 0, z + 250);
    this.scene.add(this.tower);
    this.collision.addBox(
      new THREE.Vector3(x - 12, 0, z + 238),
      new THREE.Vector3(x + 12, 78, z + 262),
      false, 'tower'
    );

    this._buildShip(x, z - 260, 0, 0.4, 0);
    this._buildShip(x + 210, z - 190, 0.4, 1.6, 1);

    this.beaconMat = beacon.material;
    this.t = 0;
  }

  _buildShip(x, z, startPhase, speed, index) {
    const g = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xeef2f4, roughness: 0.35, metalness: 0.3 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 7, 30, 10), white);
    body.position.y = 15;
    g.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(2.6, 10, 10), white);
    nose.position.y = 35;
    g.add(nose);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8, 5), white);
      fin.position.set(Math.cos(a) * 6.6, 8, Math.sin(a) * 6.6);
      fin.rotation.x = 0.3;
      fin.rotation.y = a;
      g.add(fin);
    }
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x9fd8ff, transparent: true, opacity: 0.95, toneMapped: false
    });
    const engineGlow = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 0.2, 7, 8), glowMat);
    engineGlow.position.y = 1.5;
    g.add(engineGlow);
    const rings = new THREE.Mesh(new THREE.TorusGeometry(7, 0.8, 4, 14), darkTint());
    rings.rotation.x = Math.PI / 2;
    rings.position.y = 13;
    g.add(rings);
    g.position.set(x, 0, z);

    const pts = new Float32Array(90 * 3);
    const tgeo = new THREE.BufferGeometry();
    tgeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const tmat = new THREE.PointsMaterial({
      color: 0x9fd8ff, size: 1.6, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    });
    const trail = new THREE.Points(tgeo, tmat);
    g.add(trail);

    this.scene.add(g);
    this.ships.push({
      group: g,
      trail,
      engineGlow,
      t: startPhase,
      speed,
      state: index === 0 ? 'launch' : 'arrive',
      timer: index * 8,
      target: { x, z }
    });
  }

  update(dt) {
    this.t += dt;
    this.beaconMat.opacity = 0.5 + Math.sin(this.t * 3) * 0.4;

    for (const s of this.ships) {
      s.timer -= dt;
      const g = s.group;
      if (s.state === 'dock') {
        g.visible = true;
        g.position.y = Math.max(g.position.y - dt * 90, 0);
        if (s.timer <= 0) {
          s.state = 'launch';
          s.timer = 2.5 + Math.random() * 2;
        }
      } else if (s.state === 'launch') {
        if (s.timer > 0) {
          g.position.y += dt * 0.4;
          this._emitTrail(s, dt);
          s.engineGlow.material.opacity = 0.6 + Math.random() * 0.4;
        } else {
          g.position.y += dt * 90;
          g.position.x += dt * 30 * (s.target.x > 0 ? 1 : -1) * 0.4;
          this._emitTrail(s, dt);
          if (g.position.y > 3000) {
            s.state = 'arrive';
            s.timer = 40 + Math.random() * 30;
            g.visible = false;
            g.position.set(s.target.x, 0, s.target.z);
          }
        }
      } else if (s.state === 'arrive') {
        g.visible = false;
        if (s.timer <= 0) {
          s.state = 'dock';
          s.timer = 30 + Math.random() * 20;
          g.visible = true;
          g.position.set(s.target.x, 3200, s.target.z);
          g.rotation.x = 0;
        }
      }
    }
    if (this.opts.onLaunch) {
      const launching = this.ships.find((s) => s.state === 'launch' && s.timer <= 0);
      if (launching && !this._launching) {
        this.opts.onLaunch();
      }
      this._launching = !!launching;
    }
  }

  _emitTrail(s, dt) {
    const pts = s.trail.geometry.attributes.position;
    const arr = pts.array;
    for (let i = arr.length - 1; i >= 3; i--) {
      arr[i] = arr[i - 3];
    }
    const g = s.group;
    arr[0] = g.position.x + (Math.random() - 0.5) * 1.5;
    arr[1] = g.position.y - 3;
    arr[2] = g.position.z + (Math.random() - 0.5) * 1.5;
    pts.needsUpdate = true;
  }
}

function darkTint() {
  return new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.5, metalness: 0.5 });
}
