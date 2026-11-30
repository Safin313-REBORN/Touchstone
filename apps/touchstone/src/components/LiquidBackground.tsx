import React, { useEffect, useRef, useState } from 'react';

interface LiquidBackgroundProps {
  metaballs?: boolean;
}

function isLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency || 4;
  const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
  return cores <= 2 || Boolean(conn?.saveData);
}

export const LiquidBackground: React.FC<LiquidBackgroundProps> = ({ metaballs = false }) => {
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lowPower] = useState(() => isLowPowerDevice());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!metaballs || reducedMotion || lowPower || paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTime = 0;
    const blobs = [
      { x: 0.2, y: 0.15, vx: 0.00011, vy: 0.00008, r: 260, color: 'rgba(201,162,75,0.65)' },
      { x: 0.82, y: 0.25, vx: -0.00009, vy: 0.0001, r: 230, color: 'rgba(60,203,154,0.60)' },
      { x: 0.35, y: 0.85, vx: 0.00008, vy: -0.00009, r: 290, color: 'rgba(91,140,255,0.60)' },
      { x: 0.72, y: 0.72, vx: -0.0001, vy: -0.00007, r: 210, color: 'rgba(255,122,107,0.58)' }
    ];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (t: number) => {
      if (t - lastTime >= 16) {
        lastTime = t;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.filter = 'blur(90px)';
        for (const b of blobs) {
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < 0.05 || b.x > 0.95) b.vx *= -1;
          if (b.y < 0.05 || b.y > 0.95) b.vy *= -1;
          ctx.beginPath();
          ctx.arc(b.x * canvas.width, b.y * canvas.height, b.r, 0, Math.PI * 2);
          ctx.fillStyle = b.color;
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [metaballs, reducedMotion, lowPower, paused]);

  const isStatic = reducedMotion || lowPower;

  return (
    <>
      <div
        className={`liquid-bg${paused ? ' paused' : ''}${isStatic ? ' static' : ''}`}
        aria-hidden="true"
      >
        {metaballs && !isStatic ? (
          <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
        ) : (
          <>
            <div className="liquid-blob brass" />
            <div className="liquid-blob mint" />
            <div className="liquid-blob sky" />
            <div className="liquid-blob rose" />
          </>
        )}
        <div className="liquid-vignette" />
        <div className="liquid-grain" />
      </div>

      {/* Chromium-only subtle refraction filter */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <filter id="glass-refract" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
    </>
  );
};
