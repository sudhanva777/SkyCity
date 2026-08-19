import * as THREE from 'three';
import { makeRadialTexture } from '../core/utils.js';

const VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = `
uniform vec3 uSunDir;
uniform float uTime;
uniform float uNight;
uniform float uSunEl;
uniform vec3 uZenDay;
uniform vec3 uHzDay;
uniform vec3 uZenNight;
uniform vec3 uHzNight;
uniform vec3 uSunCol;
uniform vec3 uSunsetCol;
uniform vec3 uMoonDir;

varying vec3 vDir;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash13(i);
  float b = hash13(i + vec3(1.0, 0.0, 0.0));
  float c = hash13(i + vec3(0.0, 1.0, 0.0));
  float d = hash13(i + vec3(1.0, 1.0, 0.0));
  float e = hash13(i + vec3(0.0, 0.0, 1.0));
  float g = hash13(i + vec3(1.0, 0.0, 1.0));
  float h = hash13(i + vec3(0.0, 1.0, 1.0));
  float j = hash13(i + vec3(1.0, 1.0, 1.0));
  a = mix(a, b, f.x);
  c = mix(c, d, f.x);
  e = mix(e, g, f.x);
  h = mix(h, j, f.x);
  a = mix(a, c, f.y);
  e = mix(e, h, f.y);
  return mix(a, e, f.z);
}

void main() {
  vec3 d = normalize(vDir);
  float up = d.y;

  vec3 zen = mix(uZenDay, uZenNight, uNight);
  vec3 hz = mix(uHzDay, uHzNight, uNight);
  float sunset = clamp(1.0 - abs(uSunEl) / 0.32, 0.0, 1.0);
  hz = mix(hz, uSunsetCol, sunset * (1.0 - uNight * 0.5));

  float horizonW = pow(1.0 - max(up, 0.0), 0.55);
  vec3 col = mix(zen, hz, horizonW);

  float s = dot(d, uSunDir);
  float sunVis = smoothstep(-0.12, 0.02, uSunEl);

  if (sunVis > 0.0) {
    vec3 halo = uSunCol * pow(max(s, 0.0), 6.0) * (1.6 + sunset * 2.4);
    col += halo;
    col += uSunCol * pow(max(s, 0.0), 90.0) * 1.2;
  }

  float m = dot(d, uMoonDir);
  col += vec3(0.75, 0.8, 0.9) * pow(max(m, 0.0), 120.0) * 0.55 * uNight;
  col += vec3(0.5, 0.55, 0.65) * pow(max(m, 0.0), 10.0) * 0.05 * uNight;

  vec3 rd = vec3(
    d.x * 0.87 - d.z * 0.49,
    d.y,
    d.x * 0.49 + d.z * 0.87
  );

  vec2 sp = vec2(atan(rd.z, rd.x), asin(rd.y));
  vec2 grid = vec2(210.0, 130.0);
  vec2 cell = floor(sp * grid);
  vec2 f = fract(sp * grid);

  float tw = sin(uTime * (1.6 + hash12(cell) * 3.0) + cell.x * 7.7 + cell.y * 3.3);
  tw = 0.72 + 0.28 * tw;

  float starFade = uNight * (1.0 - smoothstep(0.02, 0.2, max(s, 0.0)));

  float mw = exp(-pow(dot(rd, normalize(vec3(0.62, 0.2, -0.76))), 2.0) * 26.0);

  float rnd = hash12(cell);
  float prob = 0.0016 + mw * 0.007;
  float star = step(1.0 - prob, rnd);
  float bright = hash12(cell + 3.7);
  vec3 starCol = mix(vec3(1.0, 1.0, 1.0), vec3(0.75, 0.82, 1.0), step(0.6, bright));
  starCol = mix(starCol, vec3(1.0, 0.8, 0.6), step(0.9, bright) * step(0.5, hash12(cell + 11.3)));
  col += star * starCol * (0.25 + bright * 0.75) * tw * starFade * 0.9;

  col += vec3(1.0, 0.96, 0.85) * mw * 0.16 * starFade * (0.35 + 0.65 * hash12(cell * 3.7));
  col += vec3(0.85, 0.9, 1.0) * mw * 0.03 * starFade;

  float neb1 = vnoise(rd * 1.7 + vec3(4.2, 1.3, 7.7));
  float neb2 = vnoise(rd * 2.6 + vec3(9.1, 5.5, 2.2));
  col += vec3(0.62, 0.5, 0.85) * smoothstep(0.62, 0.75, neb1) * 0.10 * starFade;
  col += vec3(0.35, 0.7, 0.75) * smoothstep(0.6, 0.72, neb2) * 0.07 * starFade;

  float gal = step(0.999985, hash12(cell + 51.1));
  col += vec3(0.9, 0.95, 1.0) * gal * (0.5 + bright) * starFade * 1.4;

  float sw = dot(d, uSunDir);
  float swDisk = exp(-pow((1.0 - sw) / 0.16, 2.0));
  float swHalo = exp(-(1.0 - sw) / 0.62);
  float swGlow = (swDisk * 0.55 + swHalo * 0.16) * (0.25 + 0.75 * uNight) * (1.0 - uNight * 0.35);
  col += vec3(1.0, 0.93, 0.8) * swGlow * 0.55;

  col += vec3(1.0, 0.85, 0.6) * uNight * smoothstep(0.10, 0.0, abs(up)) * 0.05;

  if (up < 0.0) {
    col *= 0.45;
    col = mix(col, uZenNight, clamp(-up * 3.0, 0.0, 0.9));
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

export class Sky {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.night = 0;
    this.sunEl = 1;
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this.moonDir = new THREE.Vector3(0.5, 0.3, 0.8);

    this.uniforms = {
      uSunDir: { value: this.sunDir },
      uMoonDir: { value: this.moonDir },
      uTime: { value: 0 },
      uNight: { value: 0 },
      uSunEl: { value: 1 },
      uZenDay: { value: new THREE.Color(0x22457a) },
      uHzDay: { value: new THREE.Color(0xa2d0f2) },
      uZenNight: { value: new THREE.Color(0x02040c) },
      uHzNight: { value: new THREE.Color(0x0a141e) },
      uSunCol: { value: new THREE.Color(0xfff7e8) },
      uSunsetCol: { value: new THREE.Color(0xff9e59) }
    };

    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(45000, 40, 26),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: VERT,
        fragmentShader: FRAG,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false
      })
    );
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -100;
    scene.add(this.dome);

    this.sunGroup = new THREE.Group();
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff6dd, toneMapped: false, transparent: true });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1400, 16, 12), sunMat);
    this.sunGroup.add(sun);
    const haloTex = makeRadialTexture(128, 'rgba(255,240,205,1)', 'rgba(255,220,160,0)');
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex, color: 0xfff2cf, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    }));
    this.halo.scale.setScalar(9000);
    this.sunGroup.add(this.halo);
    this.sunGroup.visible = false;
    scene.add(this.sunGroup);

    this.heaven = new THREE.Group();
    scene.add(this.heaven);

    const moonMat = new THREE.MeshLambertMaterial({ color: 0xc9d2da, emissive: 0x222a33, emissiveIntensity: 0.4 });
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(420, 14, 12), moonMat);
    this.moonMoonPhase = 0.9;
    this.heaven.add(this.moon);

    this.planets = [];
    const planetDefs = [
      { r: 620, dist: 32500, color: 0xc9a06a, emissive: 0x4a3a20, ring: 0.55 },
      { r: 340, dist: 31800, color: 0x8fb8c9, emissive: 0x223a44, ring: 0 },
      { r: 260, dist: 33600, color: 0xa9a8b8, emissive: 0x2e2e3a, ring: 0.8 },
      { r: 470, dist: 34200, color: 0x6f9a6a, emissive: 0x1f3a22, ring: 0 },
      { r: 210, dist: 33000, color: 0xd8b0a0, emissive: 0x3a2a20, ring: 0 }
    ];
    planetDefs.forEach((pd, i) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: pd.color, emissive: pd.emissive, emissiveIntensity: 0.5 });
      const sp = new THREE.Mesh(new THREE.SphereGeometry(pd.r, 14, 12), mat);
      g.add(sp);
      if (pd.ring > 0) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(pd.r * 1.55, pd.r * 0.28, 4, 32),
          new THREE.MeshBasicMaterial({ color: pd.color, transparent: true, opacity: 0.55, toneMapped: false })
        );
        ring.rotation.x = Math.PI / 2.4;
        ring.rotation.z = 0.5;
        g.add(ring);
      }
      g.visible = true;
      this.heaven.add(g);
      this.planets.push({ group: g, dist: pd.dist, phase: i * 1.7 + 0.4, speed: 0.000011 * (i % 3 + 1) * (i % 2 ? 1 : -1), decl: 0.1 + (i % 3) * 0.22 });
    });

    this.fogColor = new THREE.Color(0xa2d0f2);
  }

  update(dt, hours, cameraPos, night) {
    this.night = night;
    const el = Math.sin(((hours - 6) / 12) * Math.PI);
    const elRad = Math.asin(el * 0.98);
    const az = ((hours - 6) / 12) * Math.PI;
    const ce = Math.cos(elRad);
    this.sunEl = el;
    this.sunDir.set(Math.cos(az) * ce, Math.sin(elRad), Math.sin(az) * ce);

    const sunset = THREE.MathUtils.clamp(1 - Math.abs(el) / 0.32, 0, 1);
    const u = this.uniforms;
    u.uTime.value += dt;
    u.uNight.value = night;
    u.uSunEl.value = el;
    u.uSunDir.value.copy(this.sunDir);

    const zenDay = new THREE.Color(0x22457a);
    const hzDay = new THREE.Color(0xa2d0f2);
    const zenNight = new THREE.Color(0x02040c);
    const hzNight = new THREE.Color(0x0a141e);
    const sunsetCol = new THREE.Color(0xff9e59);
    u.uSunCol.value.copy(new THREE.Color(0xfff7e8)).lerp(new THREE.Color(1.0, 0.55, 0.22), sunset * 0.85);
    u.uSunsetCol.value.copy(sunsetCol);
    u.uZenDay.value.copy(zenDay);
    u.uHzDay.value.copy(hzDay).lerp(sunsetCol, sunset * 0.5);
    u.uZenNight.value.copy(zenNight);
    u.uHzNight.value.copy(hzNight);

    this.dome.position.copy(cameraPos);

    this.sunGroup.visible = el > -0.25;
    if (this.sunGroup.visible) {
      this.sunGroup.position.copy(cameraPos).addScaledVector(this.sunDir, 43800);
      this.sunGroup.children[0].material.opacity = THREE.MathUtils.clamp(el * 5 + 0.08, 0, 1);
      this.halo.material.opacity = (0.25 + el * 0.4) * (1 + sunset * 1.1);
      this.halo.scale.setScalar(9000 + sunset * 14000);
    }

    this.heaven.rotation.y = -((hours - 6) / 24) * Math.PI * 2;
    this.moonMoonPhase += dt * (Math.PI * 2) / (30 * 3600);
    const mo = 0.28 + Math.sin(this.moonMoonPhase) * 0.1;
    this.moon.position.set(Math.cos(this.moonMoonPhase) * 32000, mo * 32000 * 0.9 + 2000, Math.sin(this.moonMoonPhase) * 32000);
    this.moonDir.copy(this.moon.position).normalize();
    u.uMoonDir.value.copy(this.moonDir);

    const rot = this.heaven.rotation.y;
    for (let i = 0; i < this.planets.length; i++) {
      const p = this.planets[i];
      p.phase += dt * p.speed;
      const a = p.phase * 1.0;
      const y = p.decl;
      const dir = new THREE.Vector3(Math.cos(a), y, Math.sin(a)).normalize();
      p.group.position.copy(dir).multiplyScalar(p.dist);
    }

    this.fogColor.copy(hzDay).lerp(hzNight, night).lerp(sunsetCol, sunset * 0.3);
  }

  get ambient() {
    const n = this.night;
    return {
      sky: new THREE.Color(0x8fb0d0).lerp(new THREE.Color(0x0a1420), n),
      ground: new THREE.Color(0x4a5640).lerp(new THREE.Color(0x05080c), n),
      intensity: 0.75 - n * 0.45,
      hemiGround: new THREE.Color(0x3a4438).lerp(new THREE.Color(0x030508), n)
    };
  }
}
