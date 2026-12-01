import { animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hue: number };

export function Particles({ enabled, density = 26, className }: { enabled: boolean; density?: number; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const ratio = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
    };
    resize();
    const particles: Particle[] = [];
    const spawn = (): Particle => {
      const width = canvas.width;
      const height = canvas.height;
      return {
        x: width / 2 + (Math.random() - 0.5) * width * 0.55,
        y: height * 0.72 + (Math.random() - 0.5) * height * 0.12,
        vx: (Math.random() - 0.5) * 0.25 * ratio,
        vy: -(0.25 + Math.random() * 0.6) * ratio,
        life: 0,
        max: 90 + Math.random() * 120,
        size: (0.8 + Math.random() * 1.8) * ratio,
        hue: 80 + Math.random() * 30,
      };
    };
    let frame = 0;
    const tick = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      while (particles.length < density) particles.push(spawn());
      for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        particle.life++;
        particle.x += particle.vx + Math.sin((particle.life + i) / 18) * 0.15 * ratio;
        particle.y += particle.vy;
        const t = particle.life / particle.max;
        if (t >= 1) {
          particles.splice(i, 1);
          continue;
        }
        const alpha = Math.sin(Math.PI * t) * 0.9;
        context.beginPath();
        context.fillStyle = `hsla(${particle.hue}, 75%, 65%, ${alpha})`;
        context.shadowColor = `hsla(${particle.hue}, 80%, 60%, ${alpha})`;
        context.shadowBlur = 8 * ratio;
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        context.fill();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [enabled, density]);
  return <canvas ref={canvasRef} className={className} />;
}

type Burst = { id: number; x: number; y: number };

const listeners = new Set<(burst: Burst) => void>();
let burstId = 0;

export function emitBurst(element: Element | null) {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  const burst = { id: ++burstId, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  for (const listener of listeners) listener(burst);
}

export function BurstLayer({ enabled }: { enabled: boolean }) {
  const [bursts, setBursts] = useState<Burst[]>([]);
  useEffect(() => {
    if (!enabled) return;
    const listener = (burst: Burst) => {
      setBursts((current) => [...current, burst]);
      setTimeout(() => setBursts((current) => current.filter((entry) => entry.id !== burst.id)), 1000);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, [enabled]);
  if (!enabled) return null;
  return (
    <div className="burst-layer">
      {bursts.map((burst) => (
        <BurstSparks key={burst.id} x={burst.x} y={burst.y} />
      ))}
    </div>
  );
}

function BurstSparks({ x, y }: { x: number; y: number }) {
  const [sparks] = useState(() =>
    Array.from({ length: 18 }, (_, index) => {
      const angle = (index / 18) * Math.PI * 2 + Math.random() * 0.3;
      const distance = 40 + Math.random() * 50;
      return { dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance - 20, size: 4 + Math.random() * 5, gold: index % 3 === 0 };
    }),
  );
  return (
    <>
      <motion.div
        style={{ position: "absolute", left: x - 30, top: y - 30, width: 60, height: 60, borderRadius: "50%", border: "2px solid #a6e05a" }}
        initial={{ scale: 0.2, opacity: 0.9 }}
        animate={{ scale: 1.6, opacity: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
      {sparks.map((spark, index) => (
        <motion.div
          key={index}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: spark.size,
            height: spark.size,
            borderRadius: "50%",
            background: spark.gold ? "#e8c46a" : "#b6ec6c",
            boxShadow: `0 0 10px ${spark.gold ? "#e8c46a" : "#a6e05a"}`,
          }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: spark.dx, y: [0, spark.dy, spark.dy + 40], opacity: 0, scale: 0.4 }}
          transition={{ duration: 0.85, ease: "easeOut" }}
        />
      ))}
    </>
  );
}

export function ProgressRing({ ratio, size = 44, stroke = 4, children }: { ratio: number; size?: number; stroke?: number; children?: React.ReactNode }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = useSpring(0, { stiffness: 90, damping: 18 });
  useEffect(() => {
    value.set(ratio);
  }, [ratio, value]);
  const offset = useTransform(value, (current) => circumference * (1 - current));
  const glowId = `ring-glow-${useId().replace(/:/g, "")}`;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)", overflow: "visible" }} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#ring-gradient)"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          filter={ratio > 0 ? `url(#${glowId})` : undefined}
          style={{ strokeDashoffset: offset }}
        />
        <defs>
          <filter id={glowId} filterUnits="userSpaceOnUse" x={-stroke * 3} y={-stroke * 3} width={size + stroke * 6} height={size + stroke * 6}>
            <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#a6e05a" floodOpacity="0.55" />
          </filter>
          <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#c8f26b" />
            <stop offset="1" stopColor="#6fbf3a" />
          </linearGradient>
        </defs>
      </svg>
      {children}
    </div>
  );
}

export function CountUp({ value }: { value: number }) {
  const motionValue = useMotionValue(0);
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const controls = animate(motionValue, value, { duration: 0.8, ease: "easeOut", onUpdate: (latest) => setDisplay(Math.round(latest)) });
    return () => controls.stop();
  }, [value, motionValue]);
  return <>{display}</>;
}
