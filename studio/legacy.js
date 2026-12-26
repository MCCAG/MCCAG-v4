// Original MCCAG canvas renderers extracted from the supplied Bundle.6CIVKAZ3.js.
function L(n, t, r, o, e, a = null, i = null, s = !1, c = !1) {
  const u = document.createElement("canvas"),
    d = u.getContext("2d");
  return (
    a || (a = o),
    i || (i = e),
    (u.width = a),
    (u.height = i),
    (d.imageSmoothingEnabled = c),
    s && (d.translate(a, 0), d.scale(-1, 1)),
    d.drawImage(n, t, r, o, e, 0, 0, a, i),
    u
  );
}
function _(n) {
  const t = [n.width, n.height],
    r = t[0] === 2 * t[1] ? [128, 64] : [128, 128];
  return L(n, 0, 0, ...t, ...r);
}
function Et(n) {
  if (!n) return [];
  const t = L(n, 0, 0, n.width, n.height),
    o = t.getContext("2d").getImageData(0, 0, t.width, t.height).data;
  let e = 0,
    a = 0,
    i = 0,
    s = 0;
  for (let h = 0; h < o.length; h += 4) o[h + 3] > 128 && ((a += o[h]), (i += o[h + 1]), (s += o[h + 2]), e++);
  if (e === 0) return [];
  const c = Math.floor(a / e),
    u = Math.floor(i / e),
    d = Math.floor(s / e),
    g = [];
  for (let h = -2; h <= 7; h++) {
    const m = h * 30;
    g.push(`rgb(${Math.max(0, c - m)}, ${Math.max(0, u - m)}, ${Math.max(0, d - m)})`);
  }
  return g;
}
const l = Object.freeze({
    old: {
      rightLeg: { cropBox: [8, 40, 8, 24], mirror: !1 },
      leftLeg: { cropBox: [8, 40, 8, 24], mirror: !0 },
      rightArm: { cropBox: [86, 40, 6, 24], mirror: !1 },
      leftArm: { cropBox: [86, 40, 6, 24], mirror: !0 },
      torso: { cropBox: [40, 40, 16, 24], mirror: !1 },
      head: { cropBox: [16, 16, 16, 16], mirror: !1 },
      headOuter: { cropBox: [80, 16, 16, 16], mirror: !1 },
    },
    new: {
      rightLeg: { cropBox: [8, 40, 8, 24], mirror: !1 },
      rightLegOuter: { cropBox: [8, 72, 8, 24], mirror: !1 },
      leftLeg: { cropBox: [40, 104, 8, 24], mirror: !1 },
      leftLegOuter: { cropBox: [8, 104, 8, 24], mirror: !1 },
      rightArm: { cropBox: [86, 40, 6, 24], mirror: !1 },
      rightArmOuter: { cropBox: [88, 72, 6, 24], mirror: !1 },
      leftArm: { cropBox: [74, 104, 6, 24], mirror: !1 },
      leftArmOuter: { cropBox: [104, 104, 6, 24], mirror: !1 },
      torso: { cropBox: [40, 40, 16, 24], mirror: !1 },
      torsoOuter: { cropBox: [40, 72, 16, 24], mirror: !1 },
      head: { cropBox: [16, 16, 16, 16], mirror: !1 },
      headOuter: { cropBox: [80, 16, 16, 16], mirror: !1 },
    },
  }),
  N = Object.freeze({
    head: [
      [l.new.head.cropBox, l.new.head.mirror, 37.5, [200, 200]],
      [l.new.headOuter.cropBox, l.new.headOuter.mirror, 41, [175, 175]],
    ],
    full: {
      old: [
        [l.old.torso.cropBox, l.old.torso.mirror, 8.0625, [437, 561]],
        [l.old.rightLeg.cropBox, l.old.rightLeg.mirror, 8.375, [434, 751]],
        [l.old.leftLeg.cropBox, l.old.leftLeg.mirror, 8.375, [505, 751]],
        [l.old.rightArm.cropBox, l.old.rightArm.mirror, 8.167, [388, 561]],
        [l.old.leftArm.cropBox, l.old.leftArm.mirror, 8.167, [566, 561]],
        [l.old.head.cropBox, l.old.head.mirror, 26.875, [287, 131]],
        [l.old.headOuter.cropBox, l.old.headOuter.mirror, 30.8125, [254, 107]],
      ],
      new: [
        [l.new.torso.cropBox, l.new.torso.mirror, 8.0625, [437, 561]],
        [l.new.torsoOuter.cropBox, l.new.torsoOuter.mirror, 8.6575, [432, 555]],
        [l.new.rightLeg.cropBox, l.new.rightLeg.mirror, 8.375, [434, 751]],
        [l.new.rightLegOuter.cropBox, l.new.rightLegOuter.mirror, 9.375, [428, 737]],
        [l.new.leftLeg.cropBox, l.new.leftLeg.mirror, 8.375, [505, 751]],
        [l.new.leftLegOuter.cropBox, l.new.leftLegOuter.mirror, 9.375, [503, 737]],
        [l.new.rightArm.cropBox, l.new.rightArm.mirror, 8.167, [388, 561]],
        [l.new.rightArmOuter.cropBox, l.new.rightArmOuter.mirror, 9.5, [382, 538]],
        [l.new.leftArm.cropBox, l.new.leftArm.mirror, 8.167, [566, 561]],
        [l.new.leftArmOuter.cropBox, l.new.leftArmOuter.mirror, 9.5, [564, 538]],
        [l.new.head.cropBox, l.new.head.mirror, 26.875, [287, 131]],
        [l.new.headOuter.cropBox, l.new.headOuter.mirror, 30.8125, [254, 107]],
      ],
    },
  });
function Lt(n, t, r = 0.8) {
  let o = 1 / 0,
    e = 1 / 0,
    a = -1 / 0,
    i = -1 / 0;
  for (const [g, h, m, p] of t)
    ((o = Math.min(o, g)), (e = Math.min(e, h)), (a = Math.max(a, g + m)), (i = Math.max(i, h + p)));
  const s = a - o,
    c = i - e,
    u = n.getImageData(o, e, s, c),
    d = u.data;
  for (const [g, h, m, p] of t)
    for (let w = 0; w < p; w++)
      for (let A = 0; A < m; A++) {
        const f = ((h - e + w) * s + (g - o + A)) * 4;
        ((d[f] *= r), (d[f + 1] *= r), (d[f + 2] *= r));
      }
  n.putImageData(u, o, e);
}
// The original side model used hand-picked strips from the 128-pixel working skin.
// Keep the historical crops (including the mirrored arm on 64x32) independent of modern UVs.
function originalSide(draw, image, headOnly, left) {
  const skin = _(image);
  const old = skin.height === 64;
  function strip(x, y, width, height, dx, dy, mirror = false) {
    const piece = L(skin, x, y, width, height, width * 20, height * 20, mirror);
    draw(piece, dx, dy);
  }
  strip(left ? 34 : 8, 18, 6, 14, 300, 360);
  strip(left ? 18 : 16, 18, 14, 14, 420, 360);
  if (old) strip(left ? 82 : 88, 18, 6, 14, 420, 320);
  else strip(80, 16, 16, 16, 420, 320);
  if (headOnly) return;
  strip(old ? 86 : left ? 88 : 98, 40, 6, 24, 580, 720, old && left);
  strip(40, 40, 16, 24, 340, 640);
  if (old) strip(86, 40, 4, 24, 300, 720, !left);
  else if (left) strip(80, 104, 4, 24, 300, 720);
  else strip(92, 40, 4, 24, 300, 720);
}

function layeredSide(draw, parts, headOnly, left) {
  const side = left ? "left" : "right";
  if (!headOnly) {
    const near = left ? parts.la : parts.ra;
    const far = left ? parts.ra : parts.la;
    draw(far.front.flat, 580, 720, 120, 480);
    draw(parts.body.front.flat, 340, 640, 320, 480);
    draw(near[side].flat, 300, 720, 40, 480);
    draw(near.front.flat, 340, 720, 40, 480);
  }
  const profile = parts.head[side], front = parts.head.front;
  if (profile.alignTop) {
    draw(profile.flat, 300, 320, 120, 320);
    draw(front.base, 420, 320, 280, 320);
    draw(front.outer, 420, 320, 320, 320);
    return;
  }
  draw(profile.base, 300, 360, 120, 280);
  if (front.outer) {
    const unit = front.base.width / 8;
    draw(front.base, left ? unit : 0, unit, 7 * unit, 7 * unit, 420, 360, 280, 280);
    draw(profile.outer, 300, 320, 120, 320);
    draw(front.outer, 420, 320, 320, 320);
  } else draw(front.base, 420, 360, 280, 280);
}

function Bt(image, parts, options) {
  const r = document.createElement("canvas");
  r.width = r.height = 1000;
  const o = r.getContext("2d");
  o.imageSmoothingEnabled = false;
  const headOnly = options.type === "head";
  // Reflect the layout around its crop centre, not the painted skin. The
  // historical mirror flag remains separate so existing MC1 codes replay unchanged.
  const left = options.facing === "left" && !options.mirror;
  const projectX = (x, width) => left ? (headOnly ? 1040 : 1000) - x - width : x;
  const draw = (texture, ...args) => {
    const dest = args.length === 8 ? 4 : 0;
    args[dest] = projectX(args[dest], args[dest + 2] ?? texture.width);
    o.drawImage(texture, ...args);
  };
  if (options.originalModel) originalSide(draw, image, headOnly, left);
  else layeredSide(draw, parts, headOnly, left);
  o.clearRect(340, 640, 40, 40);
  o.clearRect(620, 640, 40, 40);
  if (options.texture) Lt(o, [
    options.originalModel ? [300, 360, 120, 280] : [300, 320, 120, 320],
    [340, 640, 320, 80],
    [300, 720, 40, 280],
    [340, 720, 40, 40],
    [380, 720, 40, 280],
    [580, 760, 40, 240],
    [620, 720, 80, 40],
  ].map(([x, y, width, height]) => [projectX(x, width), y, width, height]));
  const i = document.createElement("canvas"),
    s = i.getContext("2d");
  return (
    (i.width = 1e3),
    (i.height = 1e3),
    // The common scale pass applies the adjustable silhouette shadow once.
    options.mirror && (s.translate(1000, 0), s.scale(-1, 1)),
    options.type === "head"
      ? (s.imageSmoothingEnabled = false, s.drawImage(r, 300, 320, 440, 320, 104, 212, 792, 576))
      : s.drawImage(L(r, 0, 0, 1e3, 1e3, 1200, 1200), 100, 200, 1e3, 1e3, 0, 0, 1e3, 1e3),
    i
  );
}
function Ot(n, t) {
  if (!N) return [];
  if (n === "head") return N.head;
  n === "big-head" && (n = "full");
  const r = t[0] === 2 * t[1] ? "old" : "new";
  return N[n][r];
}
function drawTotemPart(ctx, skin, base, outer, mode) {
  const [rect, mirror, scale, [x, y]] = base;
  const piece = L(skin, ...rect, rect[2] * scale, rect[3] * scale, mirror);
  // A flat overlay shares the base silhouette and casts just one shadow.
  if (outer && mode === "flat") {
    const overlay = L(skin, ...outer[0], piece.width, piece.height, outer[1]);
    piece.getContext("2d").drawImage(overlay, 0, 0);
  }
  ctx.drawImage(piece, x, y);
  if (outer && mode === "raised") {
    const [uv, flip, size, position] = outer;
    const overlay = L(skin, ...uv, uv[2] * size, uv[3] * size, flip);
    ctx.drawImage(overlay, ...position);
  }
}
function rotateAt(ctx, degrees, x, y) {
  ctx.translate(x, y);
  ctx.rotate(degrees * Math.PI / 180);
  ctx.translate(-x, -y);
}
function Ct(n, t, options) {
  let r = document.createElement("canvas");
  ((r.width = 1e3), (r.height = 1e3));
  const o = r.getContext("2d");
  ((o.shadowColor = "rgba(0, 0, 0, 0.2)"),
    (o.shadowOffsetX = 0),
    (o.shadowOffsetY = 0),
    (o.shadowBlur = 15),
    o.clearRect(0, 0, 1e3, 1e3));
  const e = [n.width, n.height];
  n = _(n);
  const a = Ot(t, e);
  const anchors = [
    [0, 0, 0], [options.turnRL, 467.5, 767], [options.turnLL, 538.5, 767],
    [options.turnRA, 412.5, 580], [options.turnLA, 590.5, 580],
    t === "head" ? [options.turnHead, 500, 800] : [options.turnHead, 502, 561],
  ];
  // Torso, two legs, two arms and head. The old 64x32 skin only has a hat.
  let index = 0;
  for (let id = t === "head" ? 5 : 0; id < anchors.length; id++) {
    const base = a[index++];
    const outer = id === 5 || n.height === 128 ? a[index++] : null;
    const mode = id === 5 ? options.layer : options.coatLayer;
    o.save();
    if (anchors[id][0] && (t !== 'big-head' || id > 2)) rotateAt(o, ...anchors[id]);
    drawTotemPart(o, n, base, outer, mode ?? "raised");
    o.restore();
  }
  if (t === "big-head") {
    const i = document.createElement("canvas"),
      s = i.getContext("2d");
    ((i.width = 1400), (i.height = 1400), (s.imageSmoothingEnabled = !1), s.drawImage(r, 0, 0, 1400, 1400));
    const c = document.createElement("canvas"),
      u = c.getContext("2d");
    return ((c.width = 1e3), (c.height = 1e3), u.drawImage(i, 200, 0, 1e3, 1e3, 0, 0, 1e3, 1e3), c);
  }
  return r;
}
function D(n, t, r) {
  return L(n, 0, 0, n.width, n.height, t, r, !1, !1);
}
function M(n, t) {
  const r = document.createElement("canvas");
  ((r.width = Math.max(n.width, t.width)), (r.height = Math.max(n.height, t.height)));
  const o = r.getContext("2d");
  return ((o.imageSmoothingEnabled = !1), o.drawImage(n, 0, 0), o.drawImage(t, 0, 0), r);
}
function H(n, t = 0, r = 0, o = null, e = null) {
  const a = n.getContext("2d", { willReadFrequently: !0 });
  ((o = o ?? n.width), (e = e ?? n.height));
  const s = a.getImageData(t, r, o, e).data,
    c = new Map();
  let u = 0,
    d = 0,
    g = 0,
    h = 0;
  for (let m = 0; m < s.length; m += 4) {
    if (s[m + 3] <= 128) continue;
    const w = s[m],
      A = s[m + 1],
      f = s[m + 2],
      v = (w << 16) | (A << 8) | f,
      y = (c.get(v) ?? 0) + 1;
    (c.set(v, y), y > u && ((u = y), (d = w), (g = A), (h = f)));
  }
  return { r: d, g, b: h };
}
function j(n, t, r = 0, o = 0, e = null, a = null) {
  const i = n.getContext("2d");
  ((e = e || n.width), (a = a || n.height));
  const s = i.getImageData(r, o, e, a),
    c = s.data;
  for (let u = 0; u < c.length; u += 4) c[u + 3] > 128 && ((c[u] = t.r), (c[u + 1] = t.g), (c[u + 2] = t.b));
  i.putImageData(s, r, o);
}
function Rt(n) {
  n.getContext("2d");
  const t = 3,
    r = 2,
    o = Math.floor(n.width / r),
    e = Math.floor(n.height / t);
  for (let a = 0; a < t; a++)
    for (let i = 0; i < r; i++) {
      const s = i * o,
        c = a * e,
        u = i === r - 1 ? n.width - o : o,
        d = a === t - 1 ? n.height - 2 * e : e,
        g = H(n, s, c, u, d);
      j(n, g, s, c, u, d);
    }
  return n;
}
function it(n) {
  n.getContext("2d");
  const t = n.height,
    r = Math.floor(t * 0.75),
    o = t - r,
    e = Math.floor(t * 0.5),
    a = H(n, 0, 0, n.width, r),
    i = H(n, 0, r, n.width, o);
  return (j(n, a, 0, 0, n.width, e), j(n, i, 0, e, n.width, t - e), n);
}
function st(n) {
  const t = H(n);
  return (j(n, t), n);
}
function X(n, t, r, o, e, a, i = "black") {
  a <= 0 ||
    ((n.fillStyle = i),
    n.fillRect(t - a, r - a, o + 2 * a, a),
    n.fillRect(t - a, r + e, o + 2 * a, a),
    n.fillRect(t - a, r - a, a, e + 2 * a),
    n.fillRect(t + o, r - a, a, e + 2 * a));
}
function Dt(n, t, r, o, e, a, i = 0) {
  if (o <= 0) return;
  const s = t / 2,
    c = r / 2,
    u = Math.sqrt(s * s + c * c),
    d = (2 * Math.PI) / o,
    g = d / 2,
    h = (i * Math.PI) / 180;
  for (let m = 0; m < o; m++) {
    const p = m * d + g + h,
      w = (m + 1) * d + g + h;
    ((n.fillStyle = m % 2 === 0 ? e : a),
      n.beginPath(),
      n.moveTo(s, c),
      n.arc(s, c, u, p, w),
      n.closePath(),
      n.fill());
  }
}
function Mt(n, t, r, o) {
  if (o <= 0) return;
  const e = t / 2,
    a = r / 2,
    i = Math.sqrt(e * e + a * a),
    s = n.createRadialGradient(e, a, 0, e, a, i),
    c = o / 100;
  (s.addColorStop(0, "rgba(0, 0, 0, 0)"),
    s.addColorStop(0.6, `rgba(0, 0, 0, ${c * 0.3})`),
    s.addColorStop(1, `rgba(0, 0, 0, ${c})`),
    (n.fillStyle = s),
    n.fillRect(0, 0, t, r));
}
function $t(n, t) {
  n = _(n);
  const r = n.height === 128 ? "new" : "old",
    o = l[r],
    e = {};
  for (const ot in o) {
    const { cropBox: gt, mirror: mt } = o[ot];
    e[ot] = L(n, ...gt, null, null, mt);
  }
  const a = o.headOuter ? M(e.head, e.headOuter) : e.head,
    i = D(a, 16, 16),
    s = o.torsoOuter ? M(e.torso, e.torsoOuter) : e.torso;
  Rt(s);
  const c = D(s, 4, 6),
    u = o.leftArmOuter && e.leftArmOuter ? M(e.leftArm, e.leftArmOuter) : e.leftArm;
  it(u);
  const d = D(u, 2, 4),
    g = o.rightArmOuter && e.rightArmOuter ? M(e.rightArm, e.rightArmOuter) : e.rightArm;
  it(g);
  const h = D(g, 2, 4),
    m = o.leftLegOuter && e.leftLegOuter ? M(e.leftLeg, e.leftLegOuter) : e.leftLeg;
  st(m);
  const p = D(m, 2, 2),
    w = o.rightLegOuter && e.rightLegOuter ? M(e.rightLeg, e.rightLegOuter) : e.rightLeg;
  st(w);
  const A = D(w, 2, 2),
    f = document.createElement("canvas");
  ((f.width = 4), (f.height = 2));
  const v = f.getContext("2d");
  ((v.imageSmoothingEnabled = !1), v.drawImage(p, 0, 0), v.drawImage(A, 2, 0));
  const y = i.width,
    k = i.height,
    b = c.width,
    Y = c.height,
    W = Math.max(d.height, h.height),
    z = f.width,
    F = f.height,
    P = Math.max(y + 2 * t.border, d.width + b + h.width + 4 * t.border, z + 2 * t.border),
    K = k + Math.max(Y, W) + F + 4 * t.border,
    T = document.createElement("canvas");
  ((T.width = P), (T.height = K));
  const S = T.getContext("2d");
  S.imageSmoothingEnabled = !1;
  let B = t.border;
  const Z = (P - y) / 2;
  (X(S, Z, B, y, k, t.border, t.color), S.drawImage(i, Z, B), (B += k + t.border));
  const C = B,
    dt = d.width + b + h.width + 2 * t.border,
    G = (P - dt) / 2;
  (X(S, G, C, d.width, d.height, t.border, t.color), S.drawImage(d, G, C));
  const U = G + d.width + t.border;
  (X(S, U, C, b, Y, t.border, t.color), S.drawImage(c, U, C));
  const J = U + b + t.border;
  (X(S, J, C, h.width, h.height, t.border, t.color), S.drawImage(h, J, C), (B += Math.max(Y, W) + t.border));
  const Q = (P - z) / 2;
  (X(S, Q, B, z, F, t.border, t.color), S.drawImage(f, Q, B));
  const R = document.createElement("canvas"),
    tt = R.getContext("2d");
  ((R.width = 1e3), (R.height = 1e3), (tt.imageSmoothingEnabled = !1));
  if (t.type === "head" || t.turnHead || t.turnLA || t.turnRA) {
    const headOnly = t.type === "head";
    const unit = headOnly ? 660 / (16 + 2 * t.border) : 20;
    tt.translate(500, 500);
    tt.scale(unit, unit);
    tt.translate(-P / 2, headOnly ? -t.border - 8 : -K / 2);
    function part(image, x, y, angle = 0, axis = image.height / 2) {
      tt.save();
      if (angle) rotateAt(tt, angle, x + image.width / 2, y + axis);
      X(tt, x, y, image.width, image.height, t.border, t.color);
      tt.drawImage(image, x, y);
      tt.restore();
    }
    if (!headOnly) {
      part(f, Q, B);
      part(c, U, C);
      part(d, G, C, t.turnLA, 1);
      part(h, J, C, t.turnRA, 1);
    }
    part(i, Z, t.border, t.turnHead, i.height + t.border / 2);
    return R;
  }
  const et = P * 20,
    rt = K * 20,
    ut = (R.width - et) / 2,
    ht = (R.height - rt) / 2;
  return (tt.drawImage(T, ut, ht, et, rt), R);
}
function Pt(n) {
  const { angle: t, colors: r, count: o, vignette: e } = n,
    a = document.createElement("canvas"),
    i = a.getContext("2d");
  return (
    (a.width = 1e3),
    (a.height = 1e3),
    (i.imageSmoothingEnabled = !1),
    Dt(i, 1e3, 1e3, o, r[0], r[1], t),
    e > 0 && Mt(i, 1e3, 1e3, e),
    a
  );
}
function Xt(n, t, r, parts) {
  if (t === "minimal") return Ct(n, r.type, r);
  if (t === "vintage") return $t(n, r);
  if (t === "side") return Bt(n, parts, r);
  throw new Error(`不支持的类型：${t}`);
}
function ct(n, t) {
  const { shadow: r, scale: o } = t,
    e = 10 * o,
    a = 10 * o,
    i = document.createElement("canvas");
  ((i.width = e), (i.height = a));
  const s = i.getContext("2d");
  if (
    ((s.shadowColor = `rgba(0, 0, 0, ${r / 100})`),
    (s.shadowOffsetX = 0),
    (s.shadowOffsetY = 0),
    (s.shadowBlur = 40 * (o / 100)),
    s.drawImage(n, 0, 0, 1e3, 1e3, 0, 0, e, a),
    e > 1e3 && a > 1e3)
  )
    return L(i, (e - 1e3) / 2, (a - 1e3) / 2, 1e3, 1e3, 1e3, 1e3);
  const c = document.createElement("canvas"),
    u = c.getContext("2d");
  return ((c.width = 1e3), (c.height = 1e3), u.drawImage(i, 0, 0, e, a, (1e3 - e) / 2, (1e3 - a) / 2, e, a), c);
}

export { Xt as legacyAvatar, ct as legacyScale, Pt as rays, Et as palette };
