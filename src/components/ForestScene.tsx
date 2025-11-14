 "use client";

import { useEffect, useRef } from "react";

type Tree = {
  x: number;
  height: number;
  width: number;
  lean: number;
  crownLayers: number;
  tone: number;
};

type Firefly = {
  x: number;
  y: number;
  radius: number;
  twinkleSpeed: number;
  wanderSpeed: number;
  wanderDistance: number;
  phaseOffset: number;
  activationDelay: number;
};

const CYCLE_DURATION = 52000;
const SUNSET_PORTION = 0.34;
const NIGHTFALL_PORTION = 0.58;
const FULL_NIGHT_PORTION = 0.78;

const fract = (value: number) => value - Math.floor(value);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const pseudoRandom = (seed: number) => {
  const x = Math.sin(seed * 127.1) * 43758.5453123;
  return fract(x);
};

const hexToRgb = (hex: string) => {
  const cleaned = hex.replace("#", "");
  const bigint = parseInt(cleaned, 16);
  return [
    (bigint >> 16) & 255,
    (bigint >> 8) & 255,
    bigint & 255,
  ] as const;
};

const mixColor = (from: string, to: string, t: number) => {
  const start = hexToRgb(from);
  const end = hexToRgb(to);
  const mixed = start.map((channel, idx) =>
    Math.round(lerp(channel, end[idx], t))
  );
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
};

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const ForestScene = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const treesRef = useRef<Tree[]>([]);
  const firefliesRef = useRef<Firefly[]>([]);
  const animationFrame = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = canvas.clientWidth;
    let height = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      treesRef.current = generateTrees(width);
      firefliesRef.current = generateFireflies(width, height);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    startTimeRef.current = performance.now();

    const render = (timestamp: number) => {
      if (!ctx) return;
      const elapsed = (timestamp - startTimeRef.current) % CYCLE_DURATION;
      const progress = elapsed / CYCLE_DURATION;
      const horizon = height * 0.68;

      drawSky(ctx, width, height, progress);
      drawSun(ctx, width, height, progress, horizon);
      drawClouds(ctx, width, height, progress);
      drawHills(ctx, width, height, progress, horizon);
      drawTrees(ctx, width, height, progress, horizon, treesRef.current);
      drawAtmosphere(ctx, width, height, progress, horizon);
      drawFireflies(
        ctx,
        width,
        height,
        progress,
        horizon,
        firefliesRef.current,
        elapsed
      );

      animationFrame.current = requestAnimationFrame(render);
    };

    animationFrame.current = requestAnimationFrame(render);

    return () => {
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current);
      }
      observer.disconnect();
    };
  }, []);

  return (
    <div className="relative flex h-screen w-screen items-stretch justify-stretch overflow-hidden">
      <canvas
        ref={canvasRef}
        className="h-full w-full"
        style={{ display: "block" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
    </div>
  );
};

export default ForestScene;

const generateTrees = (width: number): Tree[] => {
  const trees: Tree[] = [];
  const count = Math.max(30, Math.floor(width / 32));
  for (let i = 0; i < count; i++) {
    const x = (i / (count - 1)) * width + (Math.random() - 0.5) * 24;
    const height = lerp(180, 420, Math.random() ** 0.6);
    const widthBase = height * lerp(0.22, 0.32, Math.random());
    trees.push({
      x,
      height,
      width: widthBase,
      lean: lerp(-0.18, 0.18, Math.random()),
      crownLayers: Math.floor(lerp(5, 8, Math.random())),
      tone: Math.random(),
    });
  }
  trees.sort((a, b) => a.height - b.height);
  return trees;
};

const generateFireflies = (width: number, height: number): Firefly[] => {
  const fireflies: Firefly[] = [];
  const count = Math.max(160, Math.floor((width * height) / 4200));
  for (let i = 0; i < count; i++) {
    fireflies.push({
      x: Math.random() * width,
      y: lerp(height * 0.35, height * 0.92, Math.random()),
      radius: lerp(1.6, 3.4, Math.random()),
      twinkleSpeed: lerp(0.85, 1.45, Math.random()),
      wanderSpeed: lerp(0.1, 0.3, Math.random()),
      wanderDistance: lerp(6, 24, Math.random()),
      phaseOffset: Math.random() * Math.PI * 2,
      activationDelay: Math.random(),
    });
  }
  return fireflies;
};

const drawSky = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number
) => {
  const nightBlend = clamp(
    (progress - SUNSET_PORTION) / (NIGHTFALL_PORTION - SUNSET_PORTION),
    0,
    1
  );

  const topColor = mixColor(
    mixColor("#ffb27d", "#2b2e6c", nightBlend),
    "#050816",
    nightBlend * 0.8
  );
  const bottomColor = mixColor(
    mixColor("#fe845b", "#27304f", nightBlend),
    "#020b19",
    nightBlend
  );

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, topColor);
  gradient.addColorStop(0.45, mixColor("#ff9778", bottomColor, nightBlend));
  gradient.addColorStop(1, bottomColor);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  if (nightBlend > 0.35) {
    drawStars(ctx, width, height, nightBlend);
  }
};

const drawSun = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  horizon: number
) => {
  const sunPhase = clamp(progress / SUNSET_PORTION, 0, 1);
  const eased = easeInOutCubic(1 - sunPhase);
  const sunY = lerp(height * 0.25, horizon + height * 0.35, 1 - eased);
  const sunX = width * 0.62;
  const radius = lerp(height * 0.14, height * 0.1, sunPhase);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const glow = ctx.createRadialGradient(sunX, sunY, radius * 0.2, sunX, sunY, radius * 1.6);
  glow.addColorStop(0, "rgba(255, 191, 142, 0.9)");
  glow.addColorStop(0.55, "rgba(255, 137, 84, 0.55)");
  glow.addColorStop(1, "rgba(255, 112, 54, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, radius * 1.6, 0, Math.PI * 2);
  ctx.fill();

  const core = ctx.createRadialGradient(sunX, sunY, radius * 0.1, sunX, sunY, radius);
  core.addColorStop(0, "rgba(255, 225, 190, 0.95)");
  core.addColorStop(1, "rgba(255, 160, 90, 0.3)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sunX, sunY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const drawClouds = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number
) => {
  const nightBlend = clamp(
    (progress - SUNSET_PORTION) / (NIGHTFALL_PORTION - SUNSET_PORTION),
    0,
    1
  );

  const layers = 3;
  const baseOpacity = lerp(0.6, 0.18, nightBlend);

  ctx.save();
  ctx.globalAlpha = baseOpacity;
  for (let i = 0; i < layers; i++) {
    const offset = i * 120;
    const y = lerp(height * 0.18, height * 0.32, i / layers);
    const color = mixColor(
      "#fcb58b",
      "#404d70",
      clamp(nightBlend + i * 0.1, 0, 1)
    );
    ctx.fillStyle = color;
    const cloudWidth = width * lerp(0.25, 0.5, pseudoRandom(i * 12.2 + 0.5));
    ctx.beginPath();
    const segments = 7;
    for (let j = 0; j <= segments; j++) {
      const x =
        ((j / segments) * width + offset * (progress * 0.6 + i * 0.2)) %
        (width + cloudWidth) -
        cloudWidth / 2;
      const baseRadius = lerp(28, 62, pseudoRandom(i * 41.7 + j * 3.9));
      const yOffset = Math.sin(j * 1.3 + progress * 6 + i) * 14;
      ctx.moveTo(x, y + yOffset);
      ctx.arc(x, y + yOffset, baseRadius, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.restore();
};

const drawHills = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  horizon: number
) => {
  const nightBlend = clamp(
    (progress - SUNSET_PORTION) / (NIGHTFALL_PORTION - SUNSET_PORTION),
    0,
    1
  );

  const layers = [
    { offset: 90, amplitude: 110, colorDay: "#485768", colorNight: "#101b27" },
    { offset: 40, amplitude: 180, colorDay: "#2f3e4f", colorNight: "#080f16" },
  ];

  ctx.save();
  layers.forEach((layer, index) => {
    const yBase = horizon + layer.offset;
    const color = mixColor(
      layer.colorDay,
      layer.colorNight,
      clamp(nightBlend + index * 0.15, 0, 1)
    );
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, yBase);
    const peaks = 6;
    for (let i = 0; i <= peaks; i++) {
      const peakX = (i / peaks) * width;
      const peakHeight =
        Math.sin(i * 0.9 + progress * 4 + index) * layer.amplitude * 0.35 +
        layer.amplitude;
      ctx.quadraticCurveTo(
        peakX - width / peaks / 2,
        yBase - peakHeight,
        peakX,
        yBase
      );
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
};

const drawTrees = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  horizon: number,
  trees: Tree[]
) => {
  const nightBlend = clamp(
    (progress - NIGHTFALL_PORTION) / (FULL_NIGHT_PORTION - NIGHTFALL_PORTION),
    0,
    1
  );

  ctx.save();
  trees.forEach((tree) => {
    const baseY = horizon + tree.height * 0.08;
    const depth = tree.height / 420;
    const shade = lerp(0.72, 0.18, nightBlend * 0.85 + depth * 0.35);
    ctx.fillStyle = `rgba(${Math.round(30 + tree.tone * 15)}, ${Math.round(
      38 + tree.tone * 12
    )}, ${Math.round(28 + tree.tone * 10)}, ${shade})`;

    ctx.beginPath();
    ctx.moveTo(tree.x, baseY);
    ctx.lineTo(tree.x + tree.width * 0.05, baseY - tree.height * 0.9);
    ctx.lineTo(tree.x + tree.width * 0.18, baseY);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < tree.crownLayers; i++) {
      const layerHeight = tree.height * (1 - i / tree.crownLayers);
      const layerWidth =
        tree.width *
        lerp(1.4, 0.1, i / (tree.crownLayers + (tree.tone > 0.5 ? 2 : 0)));
      const leanOffset = tree.lean * i * 6;
      const crownY = baseY - layerHeight;

      ctx.beginPath();
      ctx.moveTo(tree.x - layerWidth / 2 + leanOffset, crownY + tree.height * 0.12);
      ctx.quadraticCurveTo(
        tree.x + leanOffset,
        crownY - tree.height * 0.08,
        tree.x + layerWidth / 2 + leanOffset,
        crownY + tree.height * 0.12
      );
      ctx.closePath();

      const depthTone = lerp(
        45,
        12,
        clamp(nightBlend * 0.7 + i / tree.crownLayers / 1.4, 0, 1)
      );
      ctx.fillStyle = `rgba(${depthTone}, ${Math.round(
        depthTone * 0.95
      )}, ${Math.round(depthTone * 0.82)}, ${lerp(0.88, 0.28, nightBlend)})`;
      ctx.fill();
    }

    if (nightBlend > 0.5) {
      ctx.save();
      ctx.shadowBlur = 18;
      ctx.shadowColor = "rgba(40, 70, 90, 0.16)";
      ctx.strokeStyle = "rgba(25, 44, 60, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tree.x, baseY - tree.height * 0.9);
      ctx.lineTo(tree.x, baseY);
      ctx.stroke();
      ctx.restore();
    }
  });
  ctx.restore();
};

const drawAtmosphere = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  horizon: number
) => {
  const nightBlend = clamp(
    (progress - NIGHTFALL_PORTION) / (1 - NIGHTFALL_PORTION),
    0,
    1
  );

  const mist = ctx.createLinearGradient(0, horizon - 140, 0, height);
  mist.addColorStop(
    0,
    `rgba(88, 102, 112, ${lerp(0.45, 0.08, nightBlend)})`
  );
  mist.addColorStop(
    0.5,
    `rgba(40, 54, 60, ${lerp(0.38, 0.12, nightBlend)})`
  );
  mist.addColorStop(
    1,
    `rgba(12, 18, 24, ${lerp(0.64, 0.28, nightBlend)})`
  );

  ctx.fillStyle = mist;
  ctx.fillRect(0, horizon - 140, width, height - horizon + 140);
};

const drawFireflies = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  horizon: number,
  fireflies: Firefly[],
  elapsed: number
) => {
  const fireflyPhase = clamp(
    (progress - NIGHTFALL_PORTION) / (1 - NIGHTFALL_PORTION),
    0,
    1
  );

  if (fireflyPhase <= 0) return;

  const activation = easeInOutCubic(fireflyPhase);
  const totalActive = Math.floor(fireflies.length * clamp(activation * 1.15, 0.05, 1));
  const time = elapsed / 1000;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < totalActive; i++) {
    const firefly = fireflies[i];
    const appear = clamp(
      (activation - firefly.activationDelay * 0.7) / (1 - firefly.activationDelay * 0.7),
      0,
      1
    );
    if (appear <= 0) continue;

    const wander =
      Math.sin(time * firefly.wanderSpeed + firefly.phaseOffset) *
      firefly.wanderDistance;
    const wanderY =
      Math.cos(time * firefly.wanderSpeed * 0.6 + firefly.phaseOffset * 1.3) *
      firefly.wanderDistance *
      0.6;
    const x = (firefly.x + wander + width) % width;
    const y = clamp(firefly.y + wanderY, horizon - height * 0.08, height - 20);
    const twinkle =
      Math.pow(
        Math.max(
          0,
          Math.sin(
            time * 2.6 * firefly.twinkleSpeed +
              firefly.phaseOffset +
              activation * 4
          )
        ),
        2.2
      ) * appear;

    const glow = firefly.radius * (1 + twinkle * 1.4);
    ctx.shadowBlur = glow * 4.2;
    ctx.shadowColor = `rgba(168, 224, 120, ${0.5 + twinkle * 0.5})`;
    ctx.fillStyle = `rgba(196, 255, 150, ${0.38 + twinkle * 0.55})`;

    ctx.beginPath();
    ctx.arc(x, y, glow * 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = glow * 2.2;
    ctx.shadowColor = `rgba(110, 200, 255, ${0.14 + twinkle * 0.18})`;
    ctx.fillStyle = `rgba(190, 255, 210, ${0.25 + twinkle * 0.35})`;
    ctx.beginPath();
    ctx.arc(x, y, glow * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};

const drawStars = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number
) => {
  const starCount = Math.floor(220 * clamp(intensity, 0, 1));
  ctx.save();
  ctx.globalAlpha = 0.65 * intensity;
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  for (let i = 0; i < starCount; i++) {
    const x = width * pseudoRandom(i * 23.17 + 1.1);
    const y = height * 0.5 * pseudoRandom(i * 91.73 + 2.6);
    const radius = lerp(0.2, 1.4, pseudoRandom(i * 18.41 + 8.9) ** 3);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};
