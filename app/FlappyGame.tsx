"use client";

import { useEffect, useRef, useState } from "react";
import { Theme, ThemeId, themeOrder, themes } from "./themes";

const W = 420;
const H = 640;
const GROUND_H = 80;
const PIPE_W = 64;
const BIRD_X = 110;
const BIRD_R = 16;

type Pipe = { x: number; gapY: number; passed: boolean };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; kind: number };

type GameState = "idle" | "playing" | "dead";

export default function FlappyGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [themeId, setThemeId] = useState<ThemeId>("light");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [state, setState] = useState<GameState>("idle");

  // Mutable game data lives in a ref so the RAF loop doesn't re-create per render
  const gameRef = useRef({
    bird: { y: H / 2, vy: 0, rot: 0 },
    pipes: [] as Pipe[],
    particles: [] as Particle[],
    ambient: [] as Particle[],
    groundOffset: 0,
    spawnTimer: 0,
    score: 0,
    state: "idle" as GameState,
    theme: themes.light as Theme,
  });

  // Sync UI-controlled theme into the loop ref
  useEffect(() => {
    gameRef.current.theme = themes[themeId];
    seedAmbient(gameRef.current.ambient, themes[themeId]);
  }, [themeId]);

  // Persist best score across reloads, scoped per theme
  useEffect(() => {
    const stored = Number(localStorage.getItem(`flappy5:best:${themeId}`) ?? 0);
    setBest(stored);
  }, [themeId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // High-DPI crisp rendering
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.scale(dpr, dpr);

    let raf = 0;
    let lastT = performance.now();

    const reset = () => {
      const g = gameRef.current;
      g.bird.y = H / 2;
      g.bird.vy = 0;
      g.bird.rot = 0;
      g.pipes = [];
      g.particles = [];
      g.spawnTimer = 0;
      g.score = 0;
      setScore(0);
    };

    const flap = () => {
      const g = gameRef.current;
      if (g.state === "idle") {
        reset();
        g.state = "playing";
        setState("playing");
      }
      if (g.state === "playing") {
        g.bird.vy = g.theme.flap;
        // Puff particles
        for (let i = 0; i < 6; i++) {
          g.particles.push({
            x: BIRD_X - 6,
            y: g.bird.y + 6,
            vx: -1 - Math.random() * 1.5,
            vy: (Math.random() - 0.5) * 1.5,
            life: 28,
            kind: 0,
          });
        }
      } else if (g.state === "dead") {
        reset();
        g.state = "idle";
        setState("idle");
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        flap();
      }
    };
    const onClick = () => flap();
    const onTouch = (e: TouchEvent) => {
      e.preventDefault();
      flap();
    };

    window.addEventListener("keydown", onKey);
    canvas.addEventListener("mousedown", onClick);
    canvas.addEventListener("touchstart", onTouch, { passive: false });

    const tick = (now: number) => {
      const dt = Math.min(2, (now - lastT) / 16.6667);
      lastT = now;
      step(ctx, gameRef.current, dt, (s) => {
        // game over
        const prevBest = Number(
          localStorage.getItem(`flappy5:best:${gameRef.current.theme.id}`) ?? 0,
        );
        if (s > prevBest) {
          localStorage.setItem(
            `flappy5:best:${gameRef.current.theme.id}`,
            String(s),
          );
          setBest(s);
        }
        setState("dead");
      }, (s) => setScore(s));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      canvas.removeEventListener("mousedown", onClick);
      canvas.removeEventListener("touchstart", onTouch);
    };
  }, []);

  const theme = themes[themeId];

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "24px 16px 40px",
        gap: 18,
        background:
          "radial-gradient(1200px 600px at 50% -10%, #20223a 0%, #0b0b0f 60%)",
      }}
    >
      <header style={{ textAlign: "center", maxWidth: 520 }}>
        <h1
          style={{
            fontSize: 28,
            letterSpacing: -0.5,
            marginBottom: 6,
            fontWeight: 700,
          }}
        >
          Flappy Birds <span style={{ opacity: 0.6 }}>×5</span>
        </h1>
        <p style={{ opacity: 0.7, fontSize: 14 }}>{theme.blurb}</p>
      </header>

      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {themeOrder.map((id) => {
          const t = themes[id];
          const active = id === themeId;
          return (
            <button
              key={id}
              onClick={() => setThemeId(id)}
              style={{
                padding: "8px 14px",
                borderRadius: 999,
                background: active
                  ? `linear-gradient(180deg, ${t.sky[0]}, ${t.sky[1]})`
                  : "rgba(255,255,255,0.06)",
                color: active ? t.text : "#e9ecff",
                fontWeight: 600,
                fontSize: 13,
                border: active
                  ? `1px solid rgba(255,255,255,0.4)`
                  : "1px solid rgba(255,255,255,0.08)",
                boxShadow: active
                  ? "0 4px 18px rgba(0,0,0,0.35)"
                  : "none",
                transition: "transform 120ms ease",
                transform: active ? "translateY(-1px)" : "none",
              }}
            >
              {t.name}
            </button>
          );
        })}
      </div>

      <div
        style={{
          position: "relative",
          width: W,
          height: H,
          borderRadius: 18,
          overflow: "hidden",
          boxShadow:
            "0 18px 48px rgba(0,0,0,0.45), 0 2px 0 rgba(255,255,255,0.04) inset",
        }}
      >
        <canvas ref={canvasRef} style={{ display: "block" }} />

        <div
          style={{
            position: "absolute",
            top: 14,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
            color: theme.text,
            textShadow: "0 2px 8px rgba(0,0,0,0.25)",
            fontSize: 42,
            fontWeight: 800,
            letterSpacing: -1,
          }}
        >
          {score}
        </div>

        {state !== "playing" && (
          <Overlay
            theme={theme}
            state={state}
            score={score}
            best={best}
          />
        )}
      </div>

      <footer style={{ opacity: 0.55, fontSize: 12 }}>
        Tap, click, or press Space to flap.
      </footer>
    </main>
  );
}

function Overlay({
  theme,
  state,
  score,
  best,
}: {
  theme: Theme;
  state: GameState;
  score: number;
  best: number;
}) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 10,
        background:
          "linear-gradient(180deg, rgba(0,0,0,0.0), rgba(0,0,0,0.35))",
        color: theme.text,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: "rgba(255,255,255,0.85)",
          color: "#111",
          padding: "16px 22px",
          borderRadius: 16,
          textAlign: "center",
          minWidth: 220,
          boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
        }}
      >
        <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 6 }}>
          {state === "idle" ? `${theme.name} mode` : "Game over"}
        </div>
        {state === "dead" && (
          <div style={{ fontSize: 14, marginBottom: 8 }}>
            Score <b>{score}</b> · Best <b>{best}</b>
          </div>
        )}
        <div style={{ fontSize: 13, opacity: 0.75 }}>
          {state === "idle"
            ? "Press Space / tap to start"
            : "Press Space / tap to retry"}
        </div>
      </div>
    </div>
  );
}

// ---------- Game step ----------

function step(
  ctx: CanvasRenderingContext2D,
  g: ReturnType<typeof useRefStub>,
  dt: number,
  onDeath: (score: number) => void,
  onScore: (s: number) => void,
) {
  const t = g.theme;

  // Background
  drawSky(ctx, t);
  drawBackdrop(ctx, t, g.groundOffset);

  // Ambient layer (clouds/stars/leaves/sun/hearts)
  updateAmbient(g.ambient, t, dt);
  drawAmbient(ctx, g.ambient, t);

  // Pipes
  if (g.state === "playing") {
    g.spawnTimer -= dt;
    if (g.spawnTimer <= 0) {
      const margin = 70;
      const usable = H - GROUND_H - margin * 2 - t.pipeGap;
      const gapY = margin + Math.random() * usable + t.pipeGap / 2;
      g.pipes.push({ x: W + 20, gapY, passed: false });
      g.spawnTimer = 95; // ~1.6s at 60fps
    }
    for (const p of g.pipes) p.x -= t.pipeSpeed * dt;
    g.pipes = g.pipes.filter((p) => p.x > -PIPE_W - 10);
  }
  drawPipes(ctx, g.pipes, t);

  // Ground scrolls
  if (g.state !== "dead") g.groundOffset = (g.groundOffset + t.pipeSpeed * dt) % 32;
  drawGround(ctx, t, g.groundOffset);

  // Bird physics
  if (g.state === "playing") {
    g.bird.vy += t.gravity * dt;
    g.bird.y += g.bird.vy * dt;
    g.bird.rot = Math.max(-0.5, Math.min(1.2, g.bird.vy / 12));

    // Score
    for (const p of g.pipes) {
      if (!p.passed && p.x + PIPE_W < BIRD_X - BIRD_R) {
        p.passed = true;
        g.score += 1;
        onScore(g.score);
      }
    }

    // Collide
    if (collides(g.bird.y, g.pipes, t)) {
      die(g, onDeath);
    }
    if (g.bird.y + BIRD_R >= H - GROUND_H) {
      g.bird.y = H - GROUND_H - BIRD_R;
      die(g, onDeath);
    }
    if (g.bird.y - BIRD_R < 0) {
      g.bird.y = BIRD_R;
      g.bird.vy = 0;
    }
  } else if (g.state === "dead") {
    // Bird drops
    g.bird.vy += t.gravity * 1.2 * dt;
    g.bird.y = Math.min(H - GROUND_H - BIRD_R, g.bird.y + g.bird.vy * dt);
    g.bird.rot = Math.min(1.4, g.bird.rot + 0.04 * dt);
  } else {
    // Idle bob
    g.bird.y = H / 2 + Math.sin(performance.now() / 300) * 6;
    g.bird.rot = 0;
  }

  // Particles
  updateParticles(g.particles, dt);
  drawParticles(ctx, g.particles, t);

  drawBird(ctx, g.bird.y, g.bird.rot, t);
}

function die(g: ReturnType<typeof useRefStub>, onDeath: (s: number) => void) {
  if (g.state !== "playing") return;
  g.state = "dead";
  // Burst
  for (let i = 0; i < 18; i++) {
    g.particles.push({
      x: BIRD_X,
      y: g.bird.y,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 1) * 4,
      life: 40,
      kind: 1,
    });
  }
  onDeath(g.score);
}

function collides(by: number, pipes: Pipe[], t: Theme) {
  for (const p of pipes) {
    const within = BIRD_X + BIRD_R > p.x && BIRD_X - BIRD_R < p.x + PIPE_W;
    if (!within) continue;
    const top = p.gapY - t.pipeGap / 2;
    const bot = p.gapY + t.pipeGap / 2;
    if (by - BIRD_R < top || by + BIRD_R > bot) return true;
  }
  return false;
}

// ---------- Drawing ----------

function drawSky(ctx: CanvasRenderingContext2D, t: Theme) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, t.sky[0]);
  g.addColorStop(1, t.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawBackdrop(ctx: CanvasRenderingContext2D, t: Theme, offset: number) {
  // Soft theme-specific backdrop silhouettes
  ctx.save();
  ctx.globalAlpha = 0.35;
  if (t.id === "green") {
    // Distant trees
    ctx.fillStyle = "#1f5d39";
    for (let i = 0; i < 8; i++) {
      const x = (i * 70 - offset * 0.3) % (W + 80) - 40;
      ctx.beginPath();
      ctx.moveTo(x, H - GROUND_H);
      ctx.lineTo(x + 28, H - GROUND_H - 70);
      ctx.lineTo(x + 56, H - GROUND_H);
      ctx.closePath();
      ctx.fill();
    }
  } else if (t.id === "yellow") {
    // Sand dunes
    ctx.fillStyle = "#e6b96a";
    ctx.beginPath();
    ctx.moveTo(0, H - GROUND_H);
    for (let x = 0; x <= W; x += 20) {
      ctx.lineTo(x, H - GROUND_H - 30 - Math.sin((x + offset * 0.5) / 40) * 12);
    }
    ctx.lineTo(W, H - GROUND_H);
    ctx.closePath();
    ctx.fill();
  } else if (t.id === "dark") {
    // Distant moon
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = "#f6f1e0";
    ctx.beginPath();
    ctx.arc(W - 80, 110, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = t.sky[0];
    ctx.beginPath();
    ctx.arc(W - 68, 100, 30, 0, Math.PI * 2);
    ctx.fill();
  } else if (t.id === "light") {
    // City silhouette band
    ctx.fillStyle = "#9fcde8";
    for (let i = 0; i < 14; i++) {
      const x = (i * 36 - offset * 0.2) % (W + 40);
      const h = 18 + ((i * 7) % 30);
      ctx.fillRect(x, H - GROUND_H - h, 28, h);
    }
  } else if (t.id === "pink") {
    // Soft rolling sunset hills
    ctx.fillStyle = "#ffa8c8";
    ctx.beginPath();
    ctx.moveTo(0, H - GROUND_H);
    for (let x = 0; x <= W; x += 16) {
      ctx.lineTo(x, H - GROUND_H - 22 - Math.sin((x + offset) / 50) * 8);
    }
    ctx.lineTo(W, H - GROUND_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  t: Theme,
  offset: number,
) {
  ctx.fillStyle = t.ground;
  ctx.fillRect(0, H - GROUND_H, W, GROUND_H);

  // Hatch pattern
  ctx.fillStyle = t.groundDetail;
  for (let x = -32 + (offset % 32); x < W; x += 32) {
    ctx.fillRect(x, H - GROUND_H, 16, 6);
    ctx.fillRect(x + 8, H - GROUND_H + 14, 12, 4);
  }
  // Dark bottom edge for depth
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(0, H - GROUND_H, W, 3);
}

function drawPipes(ctx: CanvasRenderingContext2D, pipes: Pipe[], t: Theme) {
  for (const p of pipes) {
    const top = p.gapY - t.pipeGap / 2;
    const bot = p.gapY + t.pipeGap / 2;
    drawPipe(ctx, p.x, 0, PIPE_W, top, t, "down");
    drawPipe(ctx, p.x, bot, PIPE_W, H - GROUND_H - bot, t, "up");
  }
}

function drawPipe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  t: Theme,
  dir: "up" | "down",
) {
  // Body
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, t.pipeShadow);
  grad.addColorStop(0.4, t.pipe);
  grad.addColorStop(1, t.pipeShadow);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Cap
  const capH = 18;
  const capY = dir === "down" ? y + h - capH : y;
  ctx.fillStyle = t.pipeCap;
  ctx.fillRect(x - 4, capY, w + 8, capH);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(x - 4, capY + capH - 3, w + 8, 3);

  // Theme-specific decoration
  if (t.id === "green") {
    // Bamboo rings
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (let yy = y + 14; yy < y + h - 14; yy += 22) {
      ctx.fillRect(x, yy, w, 2);
    }
  } else if (t.id === "pink") {
    // Heart accents
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    const cx = x + w / 2;
    const accentY = dir === "down" ? capY + 6 : capY + capH - 12;
    drawHeart(ctx, cx, accentY, 4);
  } else if (t.id === "dark") {
    // Glowing seam
    ctx.fillStyle = "rgba(155,139,255,0.45)";
    ctx.fillRect(x + w / 2 - 1, y, 2, h);
  } else if (t.id === "yellow") {
    // Cactus dots
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (let yy = y + 10; yy < y + h - 10; yy += 12) {
      ctx.fillRect(x + 8, yy, 2, 2);
      ctx.fillRect(x + w - 10, yy + 6, 2, 2);
    }
  } else {
    // Light: subtle highlight stripe
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(x + 8, y, 4, h);
  }
}

function drawBird(
  ctx: CanvasRenderingContext2D,
  y: number,
  rot: number,
  t: Theme,
) {
  ctx.save();
  ctx.translate(BIRD_X, y);
  ctx.rotate(rot);

  // Glow for dark theme
  if (t.glow) {
    ctx.shadowColor = t.glow;
    ctx.shadowBlur = 20;
  }

  // Body
  ctx.fillStyle = t.bird;
  ctx.beginPath();
  ctx.arc(0, 0, BIRD_R, 0, Math.PI * 2);
  ctx.fill();

  // Belly
  ctx.shadowBlur = 0;
  ctx.fillStyle = t.birdAccent;
  ctx.beginPath();
  ctx.arc(2, 4, BIRD_R - 6, 0, Math.PI * 2);
  ctx.fill();

  // Wing flap
  const flap = Math.sin(performance.now() / 80) * 4;
  ctx.fillStyle = t.birdAccent;
  ctx.beginPath();
  ctx.ellipse(-3, 2 + flap, 9, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(7, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = t.birdEye;
  ctx.beginPath();
  ctx.arc(8.5, -4, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Beak
  ctx.fillStyle = t.beak;
  ctx.beginPath();
  ctx.moveTo(13, -1);
  ctx.lineTo(22, 1);
  ctx.lineTo(13, 4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// ---------- Particles & ambient ----------

function updateParticles(arr: Particle[], dt: number) {
  for (const p of arr) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 0.15 * dt;
    p.life -= dt;
  }
  for (let i = arr.length - 1; i >= 0; i--) if (arr[i].life <= 0) arr.splice(i, 1);
}

function drawParticles(ctx: CanvasRenderingContext2D, arr: Particle[], t: Theme) {
  for (const p of arr) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 30));
    if (p.kind === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = t.birdAccent;
      ctx.fillRect(p.x, p.y, 3, 3);
    }
  }
  ctx.globalAlpha = 1;
}

function seedAmbient(arr: Particle[], t: Theme) {
  arr.length = 0;
  const count =
    t.ambient === "stars" ? 60 : t.ambient === "sun" ? 1 : 14;
  for (let i = 0; i < count; i++) {
    arr.push({
      x: Math.random() * W,
      y: Math.random() * (H - GROUND_H - 40) + 10,
      vx:
        t.ambient === "stars"
          ? 0
          : t.ambient === "sun"
          ? 0
          : -0.2 - Math.random() * 0.5,
      vy:
        t.ambient === "leaves" || t.ambient === "hearts"
          ? 0.2 + Math.random() * 0.3
          : 0,
      life: 9999,
      kind: i,
    });
  }
}

function updateAmbient(arr: Particle[], t: Theme, dt: number) {
  for (const p of arr) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (t.ambient === "leaves" || t.ambient === "hearts") {
      p.x += Math.sin((p.y + p.kind * 9) / 30) * 0.4;
    }
    if (p.x < -30) p.x = W + 30;
    if (p.y > H - GROUND_H) {
      p.y = -10;
      p.x = Math.random() * W;
    }
  }
}

function drawAmbient(ctx: CanvasRenderingContext2D, arr: Particle[], t: Theme) {
  if (t.ambient === "sun") {
    // Big soft sun (just one element)
    const cx = 90;
    const cy = 110;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 90);
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.4, "rgba(255,236,160,0.7)");
    grad.addColorStop(1, "rgba(255,236,160,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff8c4";
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (t.ambient === "stars") {
    for (const p of arr) {
      const tw = 0.5 + 0.5 * Math.sin((performance.now() + p.kind * 137) / 400);
      ctx.globalAlpha = 0.6 + 0.4 * tw;
      ctx.fillStyle = "#f8f4ff";
      ctx.fillRect(p.x, p.y, 2, 2);
    }
    ctx.globalAlpha = 1;
    return;
  }

  if (t.ambient === "clouds") {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (const p of arr) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
      ctx.arc(p.x + 14, p.y + 2, 12, 0, Math.PI * 2);
      ctx.arc(p.x - 12, p.y + 3, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (t.ambient === "leaves") {
    ctx.fillStyle = "#cdeb88";
    for (const p of arr) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.x + p.y) / 30);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  if (t.ambient === "hearts") {
    for (const p of arr) {
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      drawHeart(ctx, p.x, p.y, 4);
    }
    return;
  }
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s);
  ctx.bezierCurveTo(x + s, y, x + s * 2, y + s / 2, x, y + s * 2);
  ctx.bezierCurveTo(x - s * 2, y + s / 2, x - s, y, x, y + s);
  ctx.fill();
}

// Type helper so step() gets the right shape from the ref without recursion
function useRefStub() {
  return {
    bird: { y: 0, vy: 0, rot: 0 },
    pipes: [] as Pipe[],
    particles: [] as Particle[],
    ambient: [] as Particle[],
    groundOffset: 0,
    spawnTimer: 0,
    score: 0,
    state: "idle" as GameState,
    theme: themes.light as Theme,
  };
}
