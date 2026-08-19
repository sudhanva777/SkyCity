export const SPECIAL_ZONES = [
  { id: 'spaceport', name: 'Spaceport', type: 'transit', x: 0, z: 3400, r: 620 },
  { id: 'elevator', name: 'Orbital Elevator', type: 'transit', x: 0, z: 5400, r: 620 },
  { id: 'observatory', name: 'Central Observatory', type: 'landmark', x: 2300, z: 1800, r: 520 },
  { id: 'lake', name: 'Lake Gardens', type: 'nature', x: -672, z: 672, r: 420 },
  { id: 'beach', name: 'Beachfront', type: 'nature', x: 2380, z: 300, r: 900 },
  { id: 'interior', name: 'Memory Museum Interior', type: 'interior', x: 400, z: -3212, r: 90 }
];

export function buildZones(districts) {
  const zones = [
    ...districts.map((d) => ({ id: d.id, name: d.name, type: 'district', x: d.cx, z: d.cz, r: d.r })),
    ...SPECIAL_ZONES
  ];
  const zoneAt = (x, z) => {
    let best = null;
    let bestScore = Infinity;
    for (const zz of zones) {
      const d = Math.hypot(x - zz.x, z - zz.z);
      const score = d / zz.r;
      if (score < 1.15 && score < bestScore) {
        bestScore = score;
        best = zz;
      }
    }
    if (best) return best;
    return { id: 'outskirts', name: 'Outskirts', type: 'wild', x: 0, z: 0, r: 0 };
  };
  return { zones, zoneAt };
}