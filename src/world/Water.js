import * as THREE from 'three';

const WATER_VERT = `
uniform float uTime;
varying vec3 vWPos;
varying vec3 vNorm;
void main() {
  vec3 p = position;
  float h = sin(p.x * 0.9 + uTime * 1.5) * 0.85
          + sin(p.z * 0.7 - uTime * 1.1) * 0.55
          + sin((p.x + p.z) * 0.35 + uTime * 0.7) * 0.35;
  float e = 1.0;
  float hx = sin((p.x + e) * 0.9 + uTime * 1.5) + sin(p.z * 0.7 - uTime * 1.1) + sin((p.x + e + p.z) * 0.35 + uTime * 0.7);
  float hz = sin(p.x * 0.9 + uTime * 1.5) + sin((p.z + e) * 0.7 - uTime * 1.1) + sin((p.x + p.z + e) * 0.35 + uTime * 0.7);
  p.y += h;
  vNorm = normalize(vec3(hx - h, e, hz - h));
  vWPos = (modelMatrix * vec4(p, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const WATER_FRAG = `
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyCol;
uniform vec3 uDeepCol;
uniform vec3 uFogCol;
uniform float uFogDensity;
uniform float uNight;
uniform float uTime;
varying vec3 vWPos;
varying vec3 vNorm;
void main() {
  vec3 n = normalize(vNorm);
  vec3 v = normalize(cameraPosition - vWPos);
  float ndv = max(dot(n, v), 0.0);
  float fres = pow(1.0 - ndv, 2.4);
  vec3 col = mix(uDeepCol, uSkyCol, fres * 0.7);
  float glint = sin(vWPos.x * 0.8 + uTime) * sin(vWPos.z * 0.6 - uTime);
  col += vec3(0.6, 0.7, 0.75) * glint * 0.012;
  vec3 r = reflect(-uSunDir, n);
  float spec = pow(max(dot(r, v), 0.0), 110.0);
  col += uSunCol * spec * 1.5 * (1.0 - uNight * 0.85);
  col = mix(col, uDeepCol * 0.5 + uSkyCol * 0.06, uNight * 0.45);
  float dist = length(cameraPosition - vWPos);
  float fogF = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
  col = mix(col, uFogCol, fogF);
  gl_FragColor = vec4(col, 0.97);
}
`;

export class Water {
  constructor(scene) {
    this.scene = scene;
    this.uniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color(0xfff0d0) },
      uSkyCol: { value: new THREE.Color(0x9fd0f2) },
      uDeepCol: { value: new THREE.Color(0x14403f) },
      uFogCol: { value: new THREE.Color(0xa2d0f2) },
      uFogDensity: { value: 0.00028 },
      uNight: { value: 0 }
    };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide
    });

    this.lake = new THREE.Mesh(new THREE.CircleGeometry(235, 56), this.mat);
    this.lake.rotation.x = -Math.PI / 2;
    this.lake.position.set(-672, -1.1, 672);
    this.scene.add(this.lake);

    this.canal = new THREE.Mesh(new THREE.RingGeometry(1265, 1435, 96), this.mat);
    this.canal.rotation.x = -Math.PI / 2;
    this.canal.position.y = -0.7;
    this.scene.add(this.canal);

    this.fountains = [];
    this._buildFountain(0, 62, 1.4);
    this._buildFountain(140, -60, 0.9);
    this._buildFountain(-330, -330, 0.8);
  }

  _buildFountain(x, z, scale) {
    const n = 200;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = x + (Math.random() - 0.5) * 0.6;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.6;
      vel[i * 3] = (Math.random() - 0.5) * 1.4;
      vel[i * 3 + 1] = 4 + Math.random() * 3.4;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd8f4ff,
      size: 0.22 * scale,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    this.fountains.push({ pts, pos, vel, n, x, z, scale, t: Math.random() * 10 });
  }

  depthAt(x, z) {
    const d = Math.hypot(x + 672, z - 672);
    if (d < 235) return -1.1;
    const cd = Math.abs(Math.hypot(x, z) - 1350);
    if (cd < 85) return -0.7;
    return 0;
  }

  update(dt, sunDir, sunCol, skyCol, fogCol, fogDensity, night) {
    const u = this.uniforms;
    u.uTime.value += dt;
    u.uSunDir.value.copy(sunDir);
    u.uSunCol.value.copy(sunCol);
    u.uSkyCol.value.copy(skyCol);
    u.uFogCol.value.copy(fogCol);
    u.uFogDensity.value = fogDensity;
    u.uNight.value = night;

    for (const f of this.fountains) {
      f.t += dt;
      const p = f.pos;
      for (let i = 0; i < f.n; i++) {
        const ix = i * 3;
        p[ix + 1] += f.vel[ix + 1] * dt;
        p[ix] += f.vel[ix] * dt + Math.sin(f.t * 2 + i) * dt * 0.4;
        p[ix + 2] += f.vel[ix + 2] * dt;
        if (p[ix + 1] > 3.2 * f.scale || p[ix + 1] < 0) {
          p[ix] = f.x + (Math.random() - 0.5) * 0.6;
          p[ix + 1] = 0.05;
          p[ix + 2] = f.z + (Math.random() - 0.5) * 0.6;
          f.vel[ix + 1] = (4 + Math.random() * 3.4) * f.scale;
        }
      }
      f.pts.geometry.attributes.position.needsUpdate = true;
    }
  }
}
