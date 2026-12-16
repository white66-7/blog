const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const easeOutCubic = (p) => 1 - Math.pow(1 - p, 3);
const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function toRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a, b, t) {
  return [
    clamp255(a[0] + (b[0] - a[0]) * t),
    clamp255(a[1] + (b[1] - a[1]) * t),
    clamp255(a[2] + (b[2] - a[2]) * t),
  ];
}

// 每个粒子在基础色上做一点明度抖动，避免"整块同色"的塑料感
function jitter(rgb, amt = 14) {
  const d = rand(-amt, amt);
  return [clamp255(rgb[0] + d), clamp255(rgb[1] + d), clamp255(rgb[2] + d)];
}

// 配色：一个色系 = 主色 / 浅色 / 深色。只有暖色和绿色，没有蓝紫。
const SCHEMES = {
  red: { main: '#E23A2E', light: '#F58A6E', deep: '#B3231F' },      // 锶 → 红
  gold: { main: '#F2B134', light: '#F9D988', deep: '#DC8A1C' },     // 钠 / 铁 → 金黄
  orange: { main: '#F27B22', light: '#F9AE62', deep: '#CC5A12' },   // 橙
  green: { main: '#34B85A', light: '#8EDB8E', deep: '#1E8444' },    // 钡 → 绿
  silver: { main: '#F4F1E8', light: '#FFFFFF', deep: '#D9D2BE' },   // 钛/铝 → 银白（仅 dark）
};

const GOLD = toRgb('#F4B93E');     // 点缀用的暖金火花
const EMBER = toRgb('#B8461C');    // 烧尽前的暗橙红余烬
const ROCKET = toRgb('#F5AA46');   // 火箭和尾焰：橙金色
const WHITE = [255, 255, 255];

function makeScheme(def) {
  return { main: toRgb(def.main), light: toRgb(def.light), deep: toRgb(def.deep) };
}

// 形态参数：
// shape 球形/环形，n 粒子数，R 扩散半径，speed 初速抖动范围，drag 阻尼，g 重力，
// life 寿命(s)，size 头部直径(px)，gain 亮度，trail 拖尾点数，
// burn 稳定燃烧占寿命的比例（之后开始降温变暗），
// twinkle 尾段闪烁比例，crackle 熄灭时噼啪的比例，gold 暖金星点比例
const KINDS = {
  peony: {
    shape: 'sphere', n: 130, R: [105, 145], speed: [0.96, 1.04], drag: 2.6, g: 14,
    life: [1.7, 2.3], size: 2.3, gain: 1, trail: 5, burn: 0.55, twinkle: 0.05, crackle: 0, gold: 0.06,
  },
  chrysanthemum: {
    shape: 'sphere', n: 180, R: [125, 165], speed: [0.9, 1.04], drag: 2.2, g: 22,
    life: [2.2, 3.0], size: 2.0, gain: 1, trail: 16, burn: 0.5, twinkle: 0.3, crackle: 0.12, gold: 0.08,
  },
  willow: {
    shape: 'sphere', n: 80, R: [120, 165], speed: [0.9, 1.03], drag: 1.6, g: 60,
    life: [3.0, 4.0], size: 1.9, gain: 0.95, trail: 26, burn: 0.3, twinkle: 0.3, crackle: 0, gold: 0,
  },
  ring: {
    shape: 'ring', n: 64, R: [85, 115], speed: [0.97, 1.03], drag: 2.6, g: 14,
    life: [1.6, 2.1], size: 2.2, gain: 1, trail: 5, burn: 0.55, twinkle: 0.05, crackle: 0, gold: 0,
  },
};

// 小光晕精灵图：给头部加一点点柔光。颜色量化后再缓存，避免缓存无限增长
const spriteCache = new Map();
const q24 = (v) => Math.max(0, Math.min(255, Math.round(v / 24) * 24));
function glowFor(rgb) {
  const r = q24(rgb[0]), g = q24(rgb[1]), b = q24(rgb[2]);
  const key = `${r},${g},${b}`;
  let c = spriteCache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  const grad = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.8)`);
  grad.addColorStop(0.3, `rgba(${r},${g},${b},0.28)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = grad;
  x.fillRect(0, 0, 32, 32);
  spriteCache.set(key, c);
  return c;
}

// 星体当前颜色：（变色）→ 点燃偏亮 → 本色 → 降温成余烬。结果写进共享数组，避免每帧分配
const col = [0, 0, 0];
function starColor(s, f) {
  let r = s.rgb[0], g = s.rgb[1], b = s.rgb[2];
  if (s.to && f > 0.4) {                       // 变色星：0.4 之后渐变到第二种颜色
    const m = Math.min(1, (f - 0.4) / 0.12);
    r += (s.to[0] - r) * m; g += (s.to[1] - g) * m; b += (s.to[2] - b) * m;
  }
  if (s.hot && f < 0.12) {                     // 点燃瞬间：白热 → 本色
    const m = 1 - f / 0.12;
    r += (s.hot[0] - r) * m; g += (s.hot[1] - g) * m; b += (s.hot[2] - b) * m;
  }
  if (f > s.burn) {                            // 烧尽前：降温，偏向暗橙红
    const m = ((f - s.burn) / (1 - s.burn)) * 0.75;
    r += (EMBER[0] - r) * m; g += (EMBER[1] - g) * m; b += (EMBER[2] - b) * m;
  }
  col[0] = r | 0; col[1] = g | 0; col[2] = b | 0;
}

export function useFireworks(canvasRef, options = {}) {
  const {
    minGap = 45000,         // 两场之间的最短间隔 (ms)
    maxGap = 110000,        // 最长间隔 (ms)，间隔随机，所以什么时候来谁也猜不到
    firstDelay = 12000,     // 进入页面后第一场的延迟 (ms)：先安安静静看书，再给惊喜
    bursts = [3, 5],        // 一场包含的烟花数（含压轴）
    peak = 0.85,            // 整体最大不透明度，想更含蓄就调小
    dark = false,           // 背景是深色夜空时设 true：叠加混合 + 白热起爆 + 银白色系
    canSpawn = () => true,  // 外部控制：拖拽 / 书打开时返回 false
  } = options;

  let ctx = null;
  let w = 0;
  let h = 0;
  let running = false;
  let rafId = 0;
  let showTimer = 0;
  let last = 0;

  const rockets = [];
  const sparks = [];
  const flashes = [];
  const timers = new Set();

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (running) fn();
    }, ms);
    timers.add(id);
  }

  function resize() {
    const c = canvasRef.value;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);   // 线很细，要用够分辨率才不糊
    w = c.clientWidth;
    h = c.clientHeight;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // 按画布宽度算整体缩放：手机 0.7，更窄的屏幕继续按比例缩小，最小 0.45
  const fit = () => Math.min(w <= 768 ? 0.7 : 1, Math.max(0.45, w / 520));

  function addSpark(o) {
    sparks.push({
      t: 0, gain: 1, trail: [], twk: false, crk: false, ph: 0,
      hot: null, to: null, burn: 0.5, dep: 1,
      ...o,
    });
  }

  const rocketY = (r, p) => r.y0 + (r.ty - r.y0) * easeOutCubic(p);

  // spec: { x, ty, colors, kind, scale, layers, to }
  function launch(spec) {
    if (!ctx || !w || !h) return;
    rockets.push({ ...spec, y0: spec.ty + rand(150, 210), t: 0, T: rand(0.7, 0.9), acc: 0 });
    wake();
  }

  // colors: 这一层可用的颜色数组（rgb）；to: 变色星的第二种颜色（可空）
  function burst({ x, y, colors, kind, scale = 1, flash = true, big = false, to = null }) {
    const def = KINDS[kind];
    const k = fit() * scale;
    const n = Math.round(def.n * (w <= 768 ? 0.8 : 1) * (scale > 1 ? 1.15 : 1));
    const R = rand(def.R[0], def.R[1]) * k;

    // 球壳随机朝向 / 环的倾角与平面内旋转
    const tilt = rand(0, Math.PI * 2);
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const ringTilt = rand(0.35, 1.1);
    const GA = Math.PI * (3 - Math.sqrt(5));   // 黄金角：斐波那契球面

    for (let i = 0; i < n; i++) {
      let ux, uy, uz;
      if (def.shape === 'ring') {
        const a = (i / n) * Math.PI * 2 + rand(-0.05, 0.05);
        const px = Math.cos(a), py = Math.sin(a);
        const ex = px, ey = py * Math.cos(ringTilt);
        uz = py * Math.sin(ringTilt);
        ux = ex * ct - ey * st;
        uy = ex * st + ey * ct;
      } else {
        // 球面均匀排布，绕 x 轴转一个随机角度，再丢掉 z 投影到屏幕：
        // 星体速度相同，投影后自然"边缘密、中心疏"，像真正的球形壳
        const yy = 1 - (2 * (i + 0.5)) / n;
        const rr = Math.sqrt(1 - yy * yy);
        const phi = i * GA;
        const sx = rr * Math.cos(phi), sy = yy, sz = rr * Math.sin(phi);
        ux = sx + rand(-0.03, 0.03);
        uy = sy * ct - sz * st + rand(-0.03, 0.03);
        uz = sy * st + sz * ct;
      }

      const v0 = R * def.drag * rand(def.speed[0], def.speed[1]);
      const dep = 0.85 + 0.15 * uz;                 // 后半球更小更暗，前半球更亮
      const isGold = Math.random() < def.gold;
      const base = isGold ? GOLD : jitter(pick(colors));

      addSpark({
        x, y,
        vx: ux * v0,
        vy: uy * v0,
        drag: def.drag,
        g: def.g,
        life: rand(def.life[0], def.life[1]),
        size: def.size * rand(0.8, 1.15) * (big ? 1.1 : 1) * (isGold ? 0.85 : 1) * dep,
        gain: def.gain * (isGold ? 0.9 : 1) * dep,
        trailLen: def.trail,
        burn: def.burn,
        twk: Math.random() < def.twinkle,
        crk: Math.random() < def.crackle,
        ph: rand(0, Math.PI * 2),
        rgb: base,
        hot: dark ? mixRgb(base, WHITE, 0.8) : null,
        to: !isGold && to ? jitter(to) : null,
        dep,
      });
    }

    // 起爆闪光：瞬间的一点亮光（dark 模式下更亮、偏白）
    if (flash) {
      flashes.push({
        x, y,
        R: R * (dark ? 0.45 : 0.3),
        t: 0, T: 0.45,
        a: dark ? (big ? 0.5 : 0.35) : (big ? 0.3 : 0.2),
        rgb: dark ? mixRgb(colors[0], WHITE, 0.6) : colors[0],
      });
    }
  }

  // 熄灭时的噼啪：原地散出几粒更细的小火花
  function crackle(s) {
    for (let i = 0; i < 3; i++) {
      const ang = rand(0, Math.PI * 2);
      const v = rand(30, 60);
      addSpark({
        x: s.x, y: s.y,
        vx: Math.cos(ang) * v, vy: Math.sin(ang) * v,
        drag: 3, g: 10,
        life: rand(0.35, 0.65),
        size: 1.4, gain: 0.9,
        trailLen: 3, burn: 0.3,
        rgb: s.rgb,
      });
    }
  }

  function explode(r) {
    burst({ x: r.x, y: r.ty, colors: r.colors, kind: r.kind, scale: r.scale, big: r.scale > 1.1, to: r.to });
    for (const L of r.layers || []) {
      const fire = () => {
        burst({ x: r.x, y: r.ty, colors: L.colors, kind: L.kind, scale: r.scale * L.scale, flash: false });
        wake();
      };
      if (L.delay) later(fire, L.delay * 1000); else fire();
    }
  }

  // 一场烟花秀
  function playShow() {
    if (!w || !h) return;
    const mobile = w <= 768;
    const count = mobile ? randInt(3, 4) : randInt(bursts[0], bursts[1]);

    // 本场的两个色系：主色系 P 出现更多，副色系 Q 偶尔出现；金色 G 专给垂柳
    const names = Object.keys(SCHEMES).filter((n) => dark || n !== 'silver');
    const pn = pick(names);
    const P = makeScheme(SCHEMES[pn]);
    const Q = makeScheme(SCHEMES[pick(names.filter((n) => n !== pn))]);
    const G = makeScheme(SCHEMES.gold);

    const slots = shuffle(mobile ? [-0.32, -0.18, 0.18, 0.32] : [-0.38, -0.25, 0.25, 0.38]);
    const k = fit();
    // 普通烟花的圆心不要离边缘太近，免得半径被屏幕切掉
    const margin = 165 * k * 0.8;
    const clampX = (x) => (w > margin * 2 ? Math.min(w - margin, Math.max(margin, x)) : w / 2);
    const topY = Math.max(110, h * 0.16);
    const minTy = 160 * k + 28;
    const minTyFinale = 165 * 1.3 * k + 28;

    let t = 0;
    for (let i = 0; i < count; i++) {
      const finale = i === count - 1;
      t += finale ? rand(800, 1000) : i === 0 ? 0 : rand(320, 560);   // 压轴前停顿一拍

      let spec;
      if (finale) {
        spec = {
          x: w * (0.5 + rand(-0.05, 0.05)),
          ty: Math.max(minTyFinale, topY + rand(0, h * 0.06)),
          colors: [P.main, P.main, P.light],
          kind: 'chrysanthemum',
          scale: 1.3,
          to: null,
          layers: [
            { kind: 'peony', colors: [P.deep], scale: 0.62, delay: 0 },
            // 手机上少叠一层垂柳，压轴时同屏粒子少一半，低端机不掉帧
            ...(mobile ? [] : [{ kind: 'willow', colors: [G.main, G.main, G.light], scale: 1.05, delay: 0.3 }]),
          ],
        };
      } else {
        const kind = pick(['peony', 'peony', 'chrysanthemum', 'willow', 'ring']);
        const S = pick([P, P, Q]);
        const colors = kind === 'willow'
          ? [G.main, G.main, G.light]                                   // 垂柳永远是金色
          : pick([[S.main, S.main, S.light], [S.main, S.deep, S.light]]);
        const canShift = kind === 'peony' || kind === 'chrysanthemum';
        spec = {
          x: clampX(w * (0.5 + slots[i % slots.length] + rand(-0.03, 0.03))),
          ty: Math.max(minTy, topY + rand(h * 0.02, h * 0.26)),
          colors,
          kind,
          scale: 1,
          to: canShift && Math.random() < 0.2 ? (S === P ? Q : P).main : null,   // 20% 变色星
          layers: [],
        };
      }
      later(() => launch(spec), t);
    }
  }

  function update(dt) {
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.t += dt;

      // 火箭尾焰：边飞边往下掉橙金色的小火星
      const y = rocketY(r, Math.min(1, r.t / r.T));
      r.acc += dt * 70;
      while (r.acc >= 1) {
        r.acc -= 1;
        addSpark({
          x: r.x + rand(-1, 1), y: y + rand(0, 6),
          vx: rand(-14, 14), vy: rand(10, 40),
          drag: 2, g: 70,
          life: rand(0.35, 0.8),
          size: 1.3, gain: 0.8,
          trailLen: 4, burn: 0.2,
          rgb: jitter(ROCKET, 20),
        });
      }

      if (r.t >= r.T) {
        explode(r);
        rockets.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.t += dt;
      if (s.t >= s.life) {
        if (s.crk) crackle(s);
        sparks.splice(i, 1);
        continue;
      }
      const damp = Math.exp(-s.drag * dt);
      s.vx *= damp;
      s.vy = s.vy * damp + s.g * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.trail.push(s.x, s.y);
      if (s.trail.length > s.trailLen * 2) s.trail.splice(0, 2);
    }

    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].t += dt;
      if (flashes[i].t >= flashes[i].T) flashes.splice(i, 1);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 起爆闪光
    for (const o of flashes) {
      const p = o.t / o.T;
      const r = o.R * (0.4 + 0.6 * easeOutCubic(p));
      const a = o.a * peak * Math.pow(1 - p, 1.8);
      const [R, G, B] = o.rgb;
      const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, r);
      g.addColorStop(0, `rgba(${R},${G},${B},${a})`);
      g.addColorStop(1, `rgba(${R},${G},${B},0)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 上升的火箭：一根发丝线 + 一个橙金色的小亮点（尾焰火星由 sparks 负责）
    for (const r of rockets) {
      const p = r.t / r.T;
      const y = rocketY(r, p);
      const yTail = rocketY(r, Math.max(0, p - 0.14));
      const [R, G, B] = ROCKET;
      const g = ctx.createLinearGradient(r.x, yTail, r.x, y);
      g.addColorStop(0, `rgba(${R},${G},${B},0)`);
      g.addColorStop(1, `rgba(${R},${G},${B},${peak * 0.85})`);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(r.x, yTail);
      ctx.lineTo(r.x, y);
      ctx.stroke();

      ctx.globalAlpha = peak * 0.95;
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.beginPath();
      ctx.arc(r.x, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 火花：细拖尾 + 小亮点 + 一点点柔光
    for (const s of sparks) {
      const f = s.t / s.life;
      const fadeIn = f < 0.05 ? f / 0.05 : 1;
      let a = peak * s.gain * fadeIn;
      if (f > s.burn) a *= Math.pow(1 - (f - s.burn) / (1 - s.burn), 1.3);   // 烧尽前渐暗

      // 闪烁：真实的"闪光星"是不规则的亮灭，不是平滑的呼吸
      if (s.twk && f > s.burn * 0.8) {
        const fl = Math.sin(s.t * 47 + s.ph) + Math.sin(s.t * 29 + s.ph * 2.3);
        a *= fl > 0.2 ? 1 : 0.15;
      }

      starColor(s, f);
      const R = col[0], G = col[1], B = col[2];
      const D = s.size * (1 - 0.35 * f);
      const n = s.trail.length / 2;

      // 拖尾：发丝线，从透明渐变到实色
      ctx.globalAlpha = 1;
      if (n >= 2) {
        const g = ctx.createLinearGradient(s.trail[0], s.trail[1], s.x, s.y);
        g.addColorStop(0, `rgba(${R},${G},${B},0)`);
        g.addColorStop(1, `rgba(${R},${G},${B},${a * 0.7})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(0.6, D * 0.4);
        ctx.beginPath();
        ctx.moveTo(s.trail[0], s.trail[1]);
        for (let j = 1; j < n; j++) ctx.lineTo(s.trail[j * 2], s.trail[j * 2 + 1]);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }

      // 头部：小柔光 + 实心小点
      const G2 = D * 4;
      ctx.globalAlpha = a * 0.4;
      ctx.drawImage(glowFor(s.rgb), s.x - G2 / 2, s.y - G2 / 2, G2, G2);

      ctx.globalAlpha = a;
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, D / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(dt);
    draw();
    if (rockets.length || sparks.length || flashes.length) {
      rafId = requestAnimationFrame(frame);
    } else {
      rafId = 0;
      ctx.clearRect(0, 0, w, h);
    }
  }

  function wake() {
    if (rafId) return;
    last = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function schedule(delay = rand(minGap, maxGap)) {
    clearTimeout(showTimer);
    showTimer = setTimeout(() => {
      if (!running) return;
      // 正在拖拽 / 翻书 / 切到后台：往后推一会儿，别一松手就放
      if (document.hidden || !canSpawn()) { schedule(rand(4000, 8000)); return; }
      playShow();
      schedule();
    }, delay);
  }

  function start() {
    // 系统开了"减少动态效果"就不出烟花
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    resize();
    running = true;
    schedule(firstDelay);
  }

  function stop() {
    running = false;
    clearTimeout(showTimer);
    timers.forEach(clearTimeout);
    timers.clear();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    rockets.length = sparks.length = flashes.length = 0;
  }

  // 调试用：立刻放一场
  function play() {
    if (running) playShow();
  }

  return { start, stop, resize, play };
}