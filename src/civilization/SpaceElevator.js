import * as THREE from 'three';

export class SpaceElevator {
  constructor(scene, collision, reg) {
    this.scene = scene;
    this.collision = collision;
    this.reg = reg;
    this.cars = [];
  }

  build() {
    const x = 0, z = 5400;

    const baseMat = new THREE.MeshStandardMaterial({ color: 0xc8d2d6, roughness: 0.5, metalness: 0.4 });
    this.baseRing = new THREE.Mesh(new THREE.CylinderGeometry(70, 76, 22, 20), baseMat);
    this.baseRing.position.set(x, 11, z);
    this.scene.add(this.baseRing);
    this.collision.addBox(
      new THREE.Vector3(x - 76, 0, z - 76),
      new THREE.Vector3(x + 76, 22, z + 76),
      false, 'elevator'
    );

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI / 2 + 0.4;
      const ax = x + Math.cos(a) * 80;
      const az = z + Math.sin(a) * 80;
      const anchor = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 30, 8), baseMat);
      anchor.position.set(ax, 15, az);
      this.scene.add(anchor);
      this.collision.addBox(
        new THREE.Vector3(ax - 6, 0, az - 6),
        new THREE.Vector3(ax + 6, 30, az + 6),
        false, 'anchor'
      );
    }

    this.tether = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 4.2, 19000, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x8fb8c8, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false })
    );
    this.tether.position.set(x, 9500, z);
    this.scene.add(this.tether);

    this.tetherGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 19000, 5, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x9fd8ff, transparent: true, opacity: 0.5,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
      })
    );
    this.tetherGlow.position.set(x, 9500, z);
    this.scene.add(this.tetherGlow);

    this.topRing = new THREE.Mesh(new THREE.TorusGeometry(120, 5, 6, 40), new THREE.MeshBasicMaterial({
      color: 0xcfe4f0, transparent: true, opacity: 0.8, toneMapped: false
    }));
    this.topRing.position.set(x, 19000, z);
    this.topRing.rotation.x = Math.PI / 2;
    this.scene.add(this.topRing);

    this.topAnchor = new THREE.Mesh(new THREE.SphereGeometry(30, 12, 10), new THREE.MeshBasicMaterial({
      color: 0xd8ecf8, transparent: true, opacity: 0.85, toneMapped: false
    }));
    this.topAnchor.position.set(x, 18960, z);
    this.scene.add(this.topAnchor);

    const carMat = new THREE.MeshStandardMaterial({ color: 0xe8f0f2, roughness: 0.4, metalness: 0.3 });
    for (let i = 0; i < 6; i++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(7, 9, 7), carMat);
      car.add(body);
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(7, 1.4, 7),
        new THREE.MeshBasicMaterial({ color: 0x9fe8d0, transparent: true, opacity: 0.8, toneMapped: false })
      );
      glow.position.y = -4.6;
      car.add(glow);
      this.scene.add(car);
      this.cars.push({ mesh: car, t: i / 6, speed: 0.00028 + i * 0.00006 });
    }

    this.interactableMesh = this.baseRing;
    if (this.reg) this.reg.push({
      mesh: this.baseRing,
      label: 'ORBITAL ELEVATOR — [E] INSPECT',
      action: 'info-elevator'
    });
  }

  update(dt) {
    const t = this.cars[0] ? performance.now() / 1000 : 0;
    this.tetherGlow.material.opacity = 0.25 + Math.sin(t * 0.8) * 0.15 + this.night * 0.4;
    this.topRing.rotation.z += 0.002;

    const total = 19000 - 30;
    for (const c of this.cars) {
      c.t += dt * c.speed * 90000;
      if (c.t > 1) c.t -= 1;
      const y = 30 + total * c.t;
      c.mesh.position.set(0, y, 5400);
      c.mesh.rotation.y = t * 0.4 + c.t * 6;
    }
  }

  setNight(n) {
    this.night = n;
  }
}
