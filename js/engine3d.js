'use strict';

const LIGHT_DIR = normalize3({ x: 0.55, y: 0.72, z: -0.42 });

function normalize3(v) {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function rotatePoint(p, rx, ry, rz) {
  let x = p[0], y = p[1], z = p[2];
  if (rx) {
    const c = Math.cos(rx), s = Math.sin(rx);
    const ny = y * c - z * s, nz = y * s + z * c;
    y = ny; z = nz;
  }
  if (ry) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const nx = x * c + z * s, nz = -x * s + z * c;
    x = nx; z = nz;
  }
  if (rz) {
    const c = Math.cos(rz), s = Math.sin(rz);
    const nx = x * c - y * s, ny = x * s + y * c;
    x = nx; y = ny;
  }
  return { x, y, z };
}

function clipPolygonNearZ(camPts) {
  const out = [];
  const len = camPts.length;
  for (let i = 0; i < len; i++) {
    const cur = camPts[i];
    const prev = camPts[(i + len - 1) % len];
    const curIn = cur.z >= NEAR_Z;
    const prevIn = prev.z >= NEAR_Z;

    if (curIn !== prevIn) {
      const t = (NEAR_Z - prev.z) / (cur.z - prev.z);
      out.push({
        x: prev.x + (cur.x - prev.x) * t,
        y: prev.y + (cur.y - prev.y) * t,
        z: NEAR_Z
      });
    }
    if (curIn) out.push(cur);
  }
  return out;
}

function createPlanetMesh(radius, colorMain, colorAccent, hasRing, ringColor) {
  const rings = 6, segs = 10;
  const verts = [], faces = [];
  for (let i = 0; i <= rings; i++) {
    const phi = (Math.PI * i) / rings;
    const y = Math.cos(phi) * radius, r = Math.sin(phi) * radius;
    for (let j = 0; j < segs; j++) {
      const theta = (Math.PI * 2 * j) / segs;
      verts.push([Math.cos(theta) * r, y, Math.sin(theta) * r]);
    }
  }
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const nj = (j + 1) % segs;
      const a = i * segs + j, b = i * segs + nj, c = (i + 1) * segs + nj, d = (i + 1) * segs + j;
      const col = ((i + j) % 3 === 0) ? colorAccent : colorMain;
      if (i !== 0) faces.push({ idx: [a, b, c], color: col });
      if (i !== rings - 1) faces.push({ idx: [a, c, d], color: col });
    }
  }
  if (hasRing) {
    const rIn = radius * 1.38, rOut = radius * 1.95, rSegs = 14, baseIdx = verts.length;
    for (let j = 0; j < rSegs; j++) {
      const th = (Math.PI * 2 * j) / rSegs;
      verts.push([Math.cos(th) * rIn, 0, Math.sin(th) * rIn]);
      verts.push([Math.cos(th) * rOut, 0, Math.sin(th) * rOut]);
    }
    for (let j = 0; j < rSegs; j++) {
      const nj = (j + 1) % rSegs;
      const i0 = baseIdx + j * 2, i1 = baseIdx + j * 2 + 1;
      const i2 = baseIdx + nj * 2 + 1, i3 = baseIdx + nj * 2;
      faces.push({ idx: [i0, i1, i2, i3], color: ringColor, emissive: true });
      faces.push({ idx: [i3, i2, i1, i0], color: ringColor, emissive: true });
    }
  }
  return { verts, faces };
}

function createAsteroidMesh(radius, tintRgb) {
  const t = (1 + Math.sqrt(5)) / 2;
  const rawVerts = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
  ];
  const verts = rawVerts.map(v => {
    const len = Math.hypot(v[0], v[1], v[2]);
    const jitter = radius * (0.74 + Math.random() * 0.44);
    return [(v[0] / len) * jitter, (v[1] / len) * jitter, (v[2] / len) * jitter];
  });
  const facesIdx = [
    [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
    [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
    [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
    [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]
  ];
  const v = 0.85 + Math.random() * 0.3;
  const col = [
    Math.min(255, Math.round(tintRgb[0] * v)),
    Math.min(255, Math.round(tintRgb[1] * v)),
    Math.min(255, Math.round(tintRgb[2] * v))
  ];
  return { verts, faces: facesIdx.map(idx => ({ idx, color: col })) };
}

const MESH_SCOUT = {
  verts: [[0, 0, 11], [-10, -1, -7], [10, -1, -7], [0, 4, -5], [0, -3, -6]],
  faces: [
    { idx: [0, 3, 1], color: [230, 60, 75] },
    { idx: [0, 2, 3], color: [215, 50, 68] },
    { idx: [0, 1, 4], color: [140, 35, 50] },
    { idx: [0, 4, 2], color: [140, 35, 50] },
    { idx: [1, 3, 2], color: [255, 190, 50], emissive: true },
    { idx: [1, 2, 4], color: [255, 140, 40], emissive: true }
  ]
};

const MESH_INTERCEPTOR = {
  verts: [
    [0, 0, 14], [-5, 2, -6], [5, 2, -6], [-5, -2, -6], [5, -2, -6],
    [-16, 5, -9], [16, 5, -9], [-16, -5, -9], [16, -5, -9]
  ],
  faces: [
    { idx: [0, 2, 1], color: [255, 130, 35] },
    { idx: [0, 3, 4], color: [170, 75, 25] },
    { idx: [0, 1, 3], color: [220, 95, 30] },
    { idx: [0, 4, 2], color: [220, 95, 30] },
    { idx: [0, 1, 5], color: [240, 180, 50] },
    { idx: [0, 6, 2], color: [240, 180, 50] },
    { idx: [0, 7, 3], color: [185, 95, 30] },
    { idx: [0, 4, 8], color: [185, 95, 30] },
    { idx: [1, 2, 4, 3], color: [255, 90, 40], emissive: true }
  ]
};

const MESH_ASSAULT = {
  verts: [
    [0, 0, 19], [-10, 5, 4], [10, 5, 4], [-10, -5, 4], [10, -5, 4],
    [-18, 2, -13], [18, 2, -13], [-12, -6, -14], [12, -6, -14], [0, 9, -10]
  ],
  faces: [
    { idx: [0, 2, 1], color: [215, 45, 95] },
    { idx: [0, 3, 4], color: [130, 25, 60] },
    { idx: [0, 1, 3], color: [175, 35, 80] },
    { idx: [0, 4, 2], color: [175, 35, 80] },
    { idx: [1, 2, 9], color: [245, 70, 120] },
    { idx: [1, 9, 5], color: [190, 40, 90] },
    { idx: [2, 6, 9], color: [190, 40, 90] },
    { idx: [1, 5, 7, 3], color: [145, 30, 70] },
    { idx: [2, 4, 8, 6], color: [145, 30, 70] },
    { idx: [5, 9, 6, 8, 7], color: [255, 160, 40], emissive: true }
  ]
};

const MESH_BOSS = {
  verts: [
    [0, 0, 36], [-17, 8, 10], [17, 8, 10], [-17, -8, 10], [17, -8, 10],
    [-34, 4, -22], [34, 4, -22], [-25, -10, -24], [25, -10, -24],
    [0, 17, -16], [0, -12, -20]
  ],
  faces: [
    { idx: [0, 2, 1], color: [180, 55, 210] },
    { idx: [0, 3, 4], color: [110, 35, 145] },
    { idx: [0, 1, 3], color: [145, 45, 180] },
    { idx: [0, 4, 2], color: [145, 45, 180] },
    { idx: [1, 2, 9], color: [225, 85, 255] },
    { idx: [1, 9, 5], color: [165, 50, 195] },
    { idx: [2, 6, 9], color: [165, 50, 195] },
    { idx: [1, 5, 7, 3], color: [120, 40, 155] },
    { idx: [2, 4, 8, 6], color: [120, 40, 155] },
    { idx: [3, 7, 10], color: [95, 30, 125] },
    { idx: [4, 10, 8], color: [95, 30, 125] },
    { idx: [5, 9, 6, 8, 10, 7], color: [255, 75, 120], emissive: true }
  ]
};

const MESH_ALLY_FALCON = {
  verts: [[0, 0, 13], [-12, 0, -7], [12, 0, -7], [0, 4, -5], [0, -3, -6]],
  faces: [
    { idx: [0, 3, 1], color: [225, 248, 255] },
    { idx: [0, 2, 3], color: [200, 240, 255] },
    { idx: [0, 1, 4], color: [55, 210, 180] },
    { idx: [0, 4, 2], color: [55, 210, 180] },
    { idx: [1, 3, 2], color: [56, 243, 255], emissive: true },
    { idx: [1, 2, 4], color: [56, 243, 255], emissive: true }
  ]
};

const MESH_ALLY_THUNDER = {
  verts: [
    [0, 0, 17], [-8, 4, 3], [8, 4, 3], [-8, -4, 3], [8, -4, 3],
    [-17, 1, -11], [17, 1, -11], [-10, -5, -12], [10, -5, -12], [0, 8, -8]
  ],
  faces: [
    { idx: [0, 2, 1], color: [235, 250, 255] },
    { idx: [0, 3, 4], color: [45, 165, 155] },
    { idx: [0, 1, 3], color: [75, 215, 200] },
    { idx: [0, 4, 2], color: [75, 215, 200] },
    { idx: [1, 2, 9], color: [77, 255, 165] },
    { idx: [1, 9, 5], color: [195, 240, 250] },
    { idx: [2, 6, 9], color: [195, 240, 250] },
    { idx: [1, 5, 7, 3], color: [60, 185, 180] },
    { idx: [2, 4, 8, 6], color: [60, 185, 180] },
    { idx: [5, 9, 6, 8, 7], color: [56, 243, 255], emissive: true }
  ]
};

const MESH_ALLY_AEGIS = {
  verts: [
    [0, 0, 16], [-11, 6, 0], [11, 6, 0], [-11, -6, 0], [11, -6, 0],
    [-8, 4, -14], [8, 4, -14], [-8, -4, -14], [8, -4, -14]
  ],
  faces: [
    { idx: [0, 2, 1], color: [77, 255, 165] },
    { idx: [0, 3, 4], color: [45, 175, 120] },
    { idx: [0, 1, 3], color: [220, 255, 240] },
    { idx: [0, 4, 2], color: [220, 255, 240] },
    { idx: [1, 2, 6, 5], color: [185, 248, 230] },
    { idx: [3, 7, 8, 4], color: [50, 165, 130] },
    { idx: [1, 5, 7, 3], color: [65, 215, 165] },
    { idx: [2, 4, 8, 6], color: [65, 215, 165] },
    { idx: [5, 6, 8, 7], color: [77, 255, 255], emissive: true }
  ]
};

const MESH_COIN = {
  verts: [[0, 7, 0], [0, -7, 0], [6, 0, 0], [-6, 0, 0], [0, 0, 3], [0, 0, -3]],
  faces: [
    { idx: [0, 4, 2], color: [255, 225, 70], emissive: true },
    { idx: [0, 2, 5], color: [240, 185, 30], emissive: true },
    { idx: [0, 5, 3], color: [255, 225, 70], emissive: true },
    { idx: [0, 3, 4], color: [240, 185, 30], emissive: true },
    { idx: [1, 2, 4], color: [230, 165, 20], emissive: true },
    { idx: [1, 5, 2], color: [255, 210, 50], emissive: true },
    { idx: [1, 3, 5], color: [230, 165, 20], emissive: true },
    { idx: [1, 4, 3], color: [255, 210, 50], emissive: true }
  ]
};

function quatIdentity() {
  return { w: 1, x: 0, y: 0, z: 0 };
}

function quatNormalize(q) {
  const len = Math.hypot(q.w, q.x, q.y, q.z) || 1;
  return { w: q.w / len, x: q.x / len, y: q.y / len, z: q.z / len };
}

function quatFromAxisAngle(ax, ay, az, angle) {
  const half = angle * 0.5;
  const s = Math.sin(half);
  return { w: Math.cos(half), x: ax * s, y: ay * s, z: az * s };
}

function quatMul(a, b) {
  return {
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w
  };
}

function rotateVecByQuat(v, q) {
  const tx = 2 * (q.y * v.z - q.z * v.y);
  const ty = 2 * (q.z * v.x - q.x * v.z);
  const tz = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx)
  };
}

function rotatePlayerOrientation(turnYaw, turnPitch, turnRoll = 0) {
  let q = player.orient || quatIdentity();
  if (turnYaw) q = quatMul(q, quatFromAxisAngle(0, 1, 0, turnYaw));
  if (turnPitch) q = quatMul(q, quatFromAxisAngle(1, 0, 0, -turnPitch));
  if (turnRoll) q = quatMul(q, quatFromAxisAngle(0, 0, 1, turnRoll));
  player.orient = quatNormalize(q);
  const fwd = rotateVecByQuat({ x: 0, y: 0, z: 1 }, player.orient);
  player.yaw = Math.atan2(fwd.x, fwd.z);
  player.pitch = Math.asin(Math.max(-1, Math.min(1, fwd.y)));
}

function setPlayerEuler(yaw, pitch) {
  const qYaw = quatFromAxisAngle(0, 1, 0, yaw);
  const qPitch = quatFromAxisAngle(1, 0, 0, -pitch);
  player.orient = quatNormalize(quatMul(qYaw, qPitch));
  player.yaw = yaw;
  player.pitch = pitch;
}

function getCameraBasis() {
  const cr = Math.cos(player.roll), sr = Math.sin(player.roll);
  const q = player.orient || quatIdentity();
  const forward = rotateVecByQuat({ x: 0, y: 0, z: 1 }, q);
  const r0 = rotateVecByQuat({ x: 1, y: 0, z: 0 }, q);
  const u0 = rotateVecByQuat({ x: 0, y: 1, z: 0 }, q);

  const right = { x: r0.x * cr + u0.x * sr, y: r0.y * cr + u0.y * sr, z: r0.z * cr + u0.z * sr };
  const up = { x: u0.x * cr - r0.x * sr, y: u0.y * cr - r0.y * sr, z: u0.z * cr - r0.z * sr };
  return { forward, right, up };
}

function worldToCam(wx, wy, wz, basis) {
  const dx = wx - player.x, dy = wy - player.y, dz = wz - player.z;
  return {
    x: dx * basis.right.x + dy * basis.right.y + dz * basis.right.z,
    y: dx * basis.up.x + dy * basis.up.y + dz * basis.up.z,
    z: dx * basis.forward.x + dy * basis.forward.y + dz * basis.forward.z
  };
}

function projectCam(c) {
  if (c.z <= 0.5) return null;
  const scale = FOV / c.z;
  return { x: CX + c.x * scale, y: CY - c.y * scale, scale };
}

function pushMeshToQueue(queue, mesh, pos, rot, basis) {
  const worldVerts = [];
  const camVerts = [];
  for (let i = 0; i < mesh.verts.length; i++) {
    const rv = rotatePoint(mesh.verts[i], rot.x, rot.y, rot.z);
    const wx = pos.x + rv.x, wy = pos.y + rv.y, wz = pos.z + rv.z;
    worldVerts.push({ x: wx, y: wy, z: wz });
    camVerts.push(worldToCam(wx, wy, wz, basis));
  }

  for (let f = 0; f < mesh.faces.length; f++) {
    const face = mesh.faces[f];
    const idx = face.idx;
    const polyCam = [];
    let anyInFront = false;
    for (let k = 0; k < idx.length; k++) {
      const cv = camVerts[idx[k]];
      if (cv.z >= NEAR_Z) anyInFront = true;
      polyCam.push(cv);
    }
    if (!anyInFront) continue;

    const clipped = clipPolygonNearZ(polyCam);
    if (clipped.length < 3) continue;

    let avgZ = 0;
    const pts2d = [];
    let valid = true;
    for (let k = 0; k < clipped.length; k++) {
      avgZ += clipped[k].z;
      const pr = projectCam(clipped[k]);
      if (!pr) { valid = false; break; }
      pts2d.push(pr);
    }
    if (!valid) continue;
    avgZ /= clipped.length;

    const ax = pts2d[1].x - pts2d[0].x, ay = pts2d[1].y - pts2d[0].y;
    const bx = pts2d[2].x - pts2d[0].x, by = pts2d[2].y - pts2d[0].y;
    if (ax * by - ay * bx <= 0) continue;

    let r = face.color[0], g = face.color[1], b = face.color[2];
    if (!face.emissive) {
      const v0 = worldVerts[idx[0]], v1 = worldVerts[idx[1]], v2 = worldVerts[idx[2]];
      const ux = v1.x - v0.x, uy = v1.y - v0.y, uz = v1.z - v0.z;
      const vx = v2.x - v0.x, vy = v2.y - v0.y, vz = v2.z - v0.z;
      const n = normalize3({ x: uy * vz - uz * vy, y: uz * vx - ux * vz, z: ux * vy - uy * vx });
      const diff = Math.max(0, n.x * LIGHT_DIR.x + n.y * LIGHT_DIR.y + n.z * LIGHT_DIR.z);
      const shade = 0.32 + diff * 0.78;
      r = Math.min(255, Math.floor((r * shade) / 16) * 16);
      g = Math.min(255, Math.floor((g * shade) / 16) * 16);
      b = Math.min(255, Math.floor((b * shade) / 16) * 16);
    }

    queue.push({ type: 'poly', z: avgZ, pts: pts2d, color: `rgb(${r},${g},${b})` });
  }
}

function renderBackground(sys, basis) {
  const neb1 = worldToCam(player.x + 1200, player.y + 400, player.z + 1800, basis);
  if (neb1.z > 10) {
    const p = projectCam(neb1);
    const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 130);
    grad.addColorStop(0, sys.nebulaA);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-16, -16, W + 32, H + 32);
  }

  const neb2 = worldToCam(player.x - 1400, player.y - 300, player.z - 1200, basis);
  if (neb2.z > 10) {
    const p = projectCam(neb2);
    const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 120);
    grad.addColorStop(0, sys.nebulaB);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-16, -16, W + 32, H + 32);
  }

  if (sys.hasBlackHole) {
    const bh = worldToCam(player.x, player.y + 180, player.z + 2400, basis);
    if (bh.z > 20) {
      const p = projectCam(bh);
      const bx = Math.round(p.x), by = Math.round(p.y);
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-0.22);
      ctx.strokeStyle = '#ff9933';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, 62, 14, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffd740';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 48, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#000000';
      ctx.beginPath(); ctx.arc(bx, by, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c85cff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}
