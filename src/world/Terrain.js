import * as THREE from 'three';
import { makeCanvasTexture, mulberry32, fbm2, smooth, clamp, lerp, coastX } from '../core/utils.js';

export class Terrain {
  constructor(scene) {
    this.scene = scene;
    this.heightNoiseSeed = mulberry32(9);
  }

  build() {
    const rng = mulberry32(31);
    const tex = makeCanvasTexture(1024, (ctx, s) => {
      ctx.fillStyle = '#45564a';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 5200; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.02)';
        ctx.fillRect(rng() * s, rng() * s, 3, 3);
      }
      const plaza = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      plaza.addColorStop(0, '#7c8380');
      plaza.addColorStop(0.35, '#6d7673');
      plaza.addColorStop(1, 'rgba(90,105,95,0)');
      ctx.fillStyle = plaza;
      ctx.fillRect(0, 0, s, s);

      const lake = (lx, lz, r) => {
        const g = ctx.createRadialGradient(s / 2 + lx / 5200 * s, s / 2 + lz / 5200 * s, 0, s / 2 + lx / 5200 * s, s / 2 + lz / 5200 * s, r / 5200 * s);
        g.addColorStop(0, '#32443b');
        g.addColorStop(1, 'rgba(60,80,70,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      };
      lake(-672, 672, 280);

      const band = ctx.createLinearGradient(0, 0, 0, s);
      ctx.strokeStyle = '#5d5b50';
      ctx.lineWidth = 160 / 5200 * s * 2;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 1350 / 5200 * s, 0, Math.PI * 2);
      ctx.stroke();
      void band;

      const garden = ctx.createRadialGradient(s / 2 + 672 / 5200 * s, s / 2 - 672 / 5200 * s, 0, s / 2 + 672 / 5200 * s, s / 2 - 672 / 5200 * s, 520 / 5200 * s);
      garden.addColorStop(0, '#3f5e40');
      garden.addColorStop(1, 'rgba(60,90,60,0)');
      ctx.fillStyle = garden;
      ctx.fillRect(0, 0, s, s);

      const hill = ctx.createRadialGradient(s / 2 + 2300 / 5200 * s, s / 2 + 1800 / 5200 * s, 0, s / 2 + 2300 / 5200 * s, s / 2 + 1800 / 5200 * s, 800 / 5200 * s);
      hill.addColorStop(0, '#6d6b55');
      hill.addColorStop(1, 'rgba(80,90,70,0)');
      ctx.fillStyle = hill;
      ctx.fillRect(0, 0, s, s);

      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      for (let i = 0; i < 40; i++) {
        ctx.beginPath();
        ctx.arc(rng() * s, rng() * s, 20 + rng() * 60, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    tex.repeat.set(1, 1);

    this.ground = new THREE.Mesh(
      new THREE.CircleGeometry(5200, 200),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 })
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    const mrng = mulberry32(7);
    const mountGeo = new THREE.RingGeometry(5800, 8600, 128, 8);
    const pos = mountGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getY(i);
      const r = Math.hypot(x, z);
      const ang = Math.atan2(z, x);
      let h = 0;
      if (r > 5900) {
        const t = smooth(clamp((r - 5900) / 1400, 0, 1));
        h = fbm2(ang * 3.1 + 40, r * 0.004, 5) * 1500 * t;
      }
      if (r < 6000) h = 0;
      pos.setY(i, h);
      c.setHSL(0.28, 0.35, clamp(0.16 + h / 1500 * 0.4, 0.12, 0.5));
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      void mrng;
    }
    mountGeo.computeVertexNormals();
    mountGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.mountains = new THREE.Mesh(
      mountGeo,
      new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })
    );
    this.mountains.rotation.x = -Math.PI / 2;
    this.mountains.position.y = -2;
    this.scene.add(this.mountains);

    this.ocean = new THREE.Mesh(
      new THREE.CircleGeometry(30000, 64),
      new THREE.MeshStandardMaterial({ color: 0x0f2c38, roughness: 0.4, metalness: 0.2, transparent: true, opacity: 0.92 })
    );
    this.ocean.rotation.x = -Math.PI / 2;
    this.ocean.position.y = -18;
    this.scene.add(this.ocean);
  }

  heightAt(x, z) {
    let h = 0;
    const lakeD = Math.hypot(x + 672, z - 672);
    if (lakeD < 250) {
      h -= 1.6 * (1 - smooth(lakeD / 250));
    }
    const canalD = Math.abs(Math.hypot(x, z) - 1350);
    if (canalD < 85) {
      h -= 1.5 * (1 - smooth(canalD / 85));
    }
    const gardenD = Math.hypot(x - 672, z + 672);
    if (gardenD < 430) {
      h += 5 * (1 - smooth(gardenD / 430));
    }
    const hillD = Math.hypot(x - 2300, z - 1800);
    if (hillD < 850) {
      h += 26 * (1 - smooth(hillD / 850));
    }
    const coreD = Math.hypot(x, z);
    if (coreD > 1450 && coreD < 4600) {
      h += (fbm2(x * 0.004, z * 0.004, 3) - 0.5) * 0.5;
    }
    const coast = coastX(z);
    if (x > coast - 70) {
      const t = smooth(clamp((x - (coast - 70)) / 520, 0, 1));
      h -= 62 * t;
    }
    if (x > coast - 70 && x < coast - 14) {
      h += 0.35 * (1 - smooth((x - (coast - 70)) / 56));
    }
    return h;
  }
}
