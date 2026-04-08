"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";

/* ─── Film Grain ─── */
function FilmGrain() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let timerId;
    const SCALE = 4;
    const draw = () => {
      const w = Math.ceil(window.innerWidth / SCALE);
      const h = Math.ceil(window.innerHeight / SCALE);
      canvas.width = w;
      canvas.height = h;
      const imageData = ctx.createImageData(w, h);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = (Math.random() * 255) | 0;
        d[i] = v; d[i + 1] = v; d[i + 2] = v;
        d[i + 3] = (Math.random() * 28) | 0;
      }
      ctx.putImageData(imageData, 0, 0);
      timerId = setTimeout(draw, 50);
    };
    draw();
    return () => clearTimeout(timerId);
  }, []);
  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed", inset: 0,
        width: "100vw", height: "100vh",
        pointerEvents: "none",
        mixBlendMode: "overlay",
        opacity: 0.4,
        zIndex: 210,
        imageRendering: "pixelated",
      }}
    />
  );
}

/* ─── Cinematic Intro (fixed: no flash, no cuts) ─── */
function CinematicIntro({ onComplete }) {
  const [phase, setPhase] = useState("scan");     // scan → reveal → hold → fadeout → done
  const [showScan, setShowScan] = useState(true);
  const [showText, setShowText] = useState(false);
  const [showPresents, setShowPresents] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    // Timeline:
    // 0ms        – scan line starts
    // 500ms      – scan done, NRI INFRA TECH fades in
    // 1800ms     – PRESENTS fades in
    // 3200ms     – begin fade out
    // 4400ms     – complete, reveal main page
    const t1 = setTimeout(() => { setShowScan(false); setShowText(true); }, 500);
    const t2 = setTimeout(() => { setShowPresents(true); }, 1800);
    const t3 = setTimeout(() => { setExiting(true); }, 3200);
    const t4 = setTimeout(() => { onComplete(); }, 4400);

    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
  }, []);

  return (
    <motion.div
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: 1.2, ease: [0.25, 0.4, 0.25, 1] }}
      style={{
        position: "fixed", inset: 0, zIndex: 200,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        backgroundColor: "#000",
        overflow: "hidden",
      }}
    >
      {/* Scan line */}
      {showScan && (
        <motion.div
          initial={{ top: "0%", opacity: 0.8 }}
          animate={{ top: "100%", opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.4, 0, 1, 1] }}
          style={{
            position: "absolute",
            left: 0, right: 0,
            height: 1,
            background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.25) 50%, transparent 100%)",
            boxShadow: "0 0 20px rgba(74,123,247,0.3)",
          }}
        />
      )}

      {/* NRI INFRA TECH + PRESENTS */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: showText ? 1 : 0, y: showText ? 0 : 8 }}
        transition={{ duration: 0.8, ease: [0.25, 0.4, 0.25, 1] }}
        style={{
          display: "flex", flexDirection: "column",
          alignItems: "center", gap: "1rem",
        }}
      >
        {/* Top line */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: showText ? 1 : 0 }}
          transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
          style={{
            width: 280, height: 1,
            background: "rgba(255,255,255,0.1)",
            transformOrigin: "center",
          }}
        />

        {/* Company name */}
        <span
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "clamp(2.1rem, 4.8vw, 2.64rem)",
            letterSpacing: "0.38em",
            color: "rgba(255,255,255,0.52)",
            textTransform: "uppercase",
          }}
        >
          MELA PVT LTD
        </span>

        {/* PRESENTS */}
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: showPresents ? 0.5 : 0, y: showPresents ? 0 : 4 }}
          transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "clamp(1.26rem, 2.55vw, 1.56rem)",
            letterSpacing: "0.55em",
            color: "rgba(255,255,255,0.5)",
            textTransform: "uppercase",
          }}
        >
          PRESENTS
        </motion.span>

        {/* Bottom line */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: showText ? 1 : 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.25, 0.4, 0.25, 1] }}
          style={{
            width: 280, height: 1,
            background: "rgba(255,255,255,0.1)",
            transformOrigin: "center",
          }}
        />
      </motion.div>

      <FilmGrain />
    </motion.div>
  );
}

/* ─── WebGL Shader Background ─── */
function WebGLShader() {
  const canvasRef = useRef(null);
  const sceneRef = useRef({
    scene: null, camera: null, renderer: null,
    mesh: null, uniforms: null, animationId: null,
  });

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const refs = sceneRef.current;

    const vertexShader = `
      attribute vec3 position;
      void main() { gl_Position = vec4(position, 1.0); }
    `;
    const fragmentShader = `
      precision highp float;
      uniform vec2 resolution;
      uniform float time;
      uniform float xScale;
      uniform float yScale;
      uniform float distortion;
      void main() {
        vec2 p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);
        float d = length(p) * distortion;
        float rx = p.x * (1.0 + d);
        float gx = p.x;
        float bx = p.x * (1.0 - d);
        float r = 0.05 / abs(p.y + sin((rx + time) * xScale) * yScale);
        float g = 0.05 / abs(p.y + sin((gx + time) * xScale) * yScale);
        float b = 0.05 / abs(p.y + sin((bx + time) * xScale) * yScale);
        gl_FragColor = vec4(r, g, b, 1.0);
      }
    `;

    refs.scene = new THREE.Scene();
    refs.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    refs.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    refs.renderer.setClearColor(new THREE.Color(0x000000));
    refs.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, -1);

    refs.uniforms = {
      resolution: { value: [window.innerWidth, window.innerHeight] },
      time: { value: 0.0 },
      xScale: { value: 1.0 },
      yScale: { value: 0.5 },
      distortion: { value: 0.05 },
    };

    const positions = new THREE.BufferAttribute(
      new Float32Array([-1,-1,0, 1,-1,0, -1,1,0, 1,-1,0, -1,1,0, 1,1,0]), 3
    );
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", positions);
    const material = new THREE.RawShaderMaterial({
      vertexShader, fragmentShader, uniforms: refs.uniforms, side: THREE.DoubleSide,
    });
    refs.mesh = new THREE.Mesh(geometry, material);
    refs.scene.add(refs.mesh);

    const handleResize = () => {
      if (!refs.renderer || !refs.uniforms) return;
      refs.renderer.setSize(window.innerWidth, window.innerHeight, false);
      refs.uniforms.resolution.value = [window.innerWidth, window.innerHeight];
    };
    handleResize();

    const animate = () => {
      if (refs.uniforms) refs.uniforms.time.value += 0.01;
      if (refs.renderer && refs.scene && refs.camera)
        refs.renderer.render(refs.scene, refs.camera);
      refs.animationId = requestAnimationFrame(animate);
    };
    animate();
    window.addEventListener("resize", handleResize);

    return () => {
      if (refs.animationId) cancelAnimationFrame(refs.animationId);
      window.removeEventListener("resize", handleResize);
      if (refs.mesh) {
        refs.scene?.remove(refs.mesh);
        refs.mesh.geometry.dispose();
        if (refs.mesh.material instanceof THREE.Material) refs.mesh.material.dispose();
      }
      refs.renderer?.dispose();
    };
  }, []);

  return (
    <canvas ref={canvasRef} style={{
      position: "fixed", top: 0, left: 0,
      width: "100%", height: "100%", display: "block", zIndex: 0,
    }} />
  );
}

/* ─── Looping Hero Text ─── */
function LoopingHeroText() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const durations = [3500, 4500, 4000];
    const timer = setTimeout(() => setPhase((p) => (p + 1) % 3), durations[phase]);
    return () => clearTimeout(timer);
  }, [phase]);

  const melaStyle = {
    fontSize: "clamp(4rem, 12vw, 9rem)", fontWeight: 800,
    letterSpacing: "0.12em", lineHeight: 1,
    fontFamily: "'Outfit', sans-serif",
    background: "linear-gradient(180deg, #E8E4DD 20%, rgba(232,228,221,0.5) 100%)",
    WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
  };
  const headlineStyle = {
    fontSize: "clamp(2.2rem, 6vw, 4.5rem)", fontWeight: 800,
    lineHeight: 1.1, letterSpacing: "-0.03em", fontFamily: "'Outfit', sans-serif",
  };
  const slideUp = {
    initial: { opacity: 0, y: 40, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    exit: { opacity: 0, y: -40, filter: "blur(8px)" },
  };

  return (
    <div style={{
      position: "relative", minHeight: "clamp(4rem, 12vw, 9rem)",
      display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1.5rem",
    }}>
      <AnimatePresence mode="wait">
        {phase === 0 && (
          <motion.div key="mela" variants={slideUp} initial="initial" animate="animate" exit="exit"
            transition={{ duration: 0.8, ease: [0.25, 0.4, 0.25, 1] }} style={{ position: "absolute" }}>
            <span style={melaStyle}>MELA</span>
          </motion.div>
        )}
        {phase === 1 && (
          <motion.div key="headline" variants={slideUp} initial="initial" animate="animate" exit="exit"
            transition={{ duration: 0.8, ease: [0.25, 0.4, 0.25, 1] }} style={{ position: "absolute" }}>
            <h1 style={headlineStyle}>
              <span style={{ background: "linear-gradient(180deg, #E8E4DD 20%, rgba(232,228,221,0.7) 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                Building Something
              </span>
              <br />
              <span style={{ background: "linear-gradient(90deg, #7BA4F7 0%, rgba(255,255,255,0.85) 45%, #4A7BF7 100%)", backgroundSize: "200% 100%", animation: "gradientShift 8s ease infinite", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                Powerful
              </span>
            </h1>
          </motion.div>
        )}
        {phase === 2 && (
          <motion.div key="ai" variants={slideUp} initial="initial" animate="animate" exit="exit"
            transition={{ duration: 0.8, ease: [0.25, 0.4, 0.25, 1] }} style={{ position: "absolute" }}>
            <h1 style={headlineStyle}>
              <span style={{ background: "linear-gradient(180deg, #E8E4DD 20%, rgba(232,228,221,0.7) 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                Powered by
              </span>
              <br />
              <span style={{ background: "linear-gradient(90deg, #4A7BF7 0%, #9BB5FA 40%, #4A7BF7 80%)", backgroundSize: "200% 100%", animation: "gradientShift 6s ease infinite", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                Artificial Intelligence
              </span>
            </h1>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Pulsing dot ─── */
function PulsingDot() {
  return (
    <span style={{ position: "relative", display: "inline-flex", width: 8, height: 8 }}>
      <span style={{ position: "absolute", display: "inline-flex", width: "100%", height: "100%", borderRadius: "50%", backgroundColor: "rgba(74,123,247,0.6)", animation: "ping 2s cubic-bezier(0, 0, 0.2, 1) infinite" }} />
      <span style={{ position: "relative", display: "inline-flex", width: 8, height: 8, borderRadius: "50%", backgroundColor: "#4A7BF7" }} />
    </span>
  );
}

/* ─── Main Landing Page ─── */
export default function MelaLanding() {
  const [introComplete, setIntroComplete] = useState(false);

  const fadeUp = {
    hidden: { opacity: 0, y: 30 },
    visible: (i) => ({
      opacity: 1, y: 0,
      transition: { duration: 1, delay: 0.3 + i * 0.18, ease: [0.25, 0.4, 0.25, 1] },
    }),
  };

  return (
    <div style={{
      position: "relative", minHeight: "100vh", width: "100%",
      display: "flex", alignItems: "center", justifyContent: "center",
      overflow: "hidden", backgroundColor: "#000",
      fontFamily: "'Outfit', 'SF Pro Display', -apple-system, sans-serif",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet" />

      <style>{`
        @keyframes ping { 75%, 100% { transform: scale(2.5); opacity: 0; } }
        @keyframes gradientShift { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
        @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        @keyframes glowPulse {
          0%, 100% { text-shadow: 0 0 8px rgba(74,123,247,0.4), 0 0 20px rgba(74,123,247,0.2); }
          50% { text-shadow: 0 0 16px rgba(123,164,247,0.7), 0 0 40px rgba(74,123,247,0.4), 0 0 60px rgba(74,123,247,0.15); }
        }
        .nri-text {
          background: linear-gradient(90deg, #4A7BF7 0%, #9BB5FA 30%, #fff 50%, #9BB5FA 70%, #4A7BF7 100%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: shimmer 3s linear infinite, glowPulse 2.5s ease-in-out infinite;
        }
        ::selection { background: rgba(74,123,247,0.3); color: #fff; }
      `}</style>

      {/* Cinematic intro overlay */}
      {!introComplete && <CinematicIntro onComplete={() => setIntroComplete(true)} />}

      {/* WebGL starts after intro */}
      {introComplete && <WebGLShader />}

      {/* Main content */}
      {introComplete && (
        <motion.div
          key="main-content"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: [0.25, 0.4, 0.25, 1] }}
          style={{ position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          {/* Dark overlay */}
          <div style={{ position: "fixed", inset: 0, zIndex: 1, background: "radial-gradient(ellipse at center, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.85) 100%)", pointerEvents: "none" }} />
          {/* Vignette */}
          <div style={{ position: "fixed", inset: 0, zIndex: 1, background: "linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 30%, transparent 70%, rgba(0,0,0,0.95) 100%)", pointerEvents: "none" }} />

          {/* Nav */}
          <motion.nav
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.3, ease: [0.25, 0.4, 0.25, 1] }}
            style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 20, padding: "1.5rem 2.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}
          >
            <span style={{ fontSize: "1.05rem", fontWeight: 700, letterSpacing: "0.25em", color: "rgba(232,228,221,0.9)", fontFamily: "'Outfit', sans-serif" }}>
              MELA
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "#4A7BF7", border: "1px solid rgba(74,123,247,0.2)", padding: "0.4rem 0.85rem", borderRadius: "100px", background: "rgba(74,123,247,0.06)", backdropFilter: "blur(12px)", fontFamily: "'JetBrains Mono', monospace" }}>
              <PulsingDot />
              Under Construction
            </div>
          </motion.nav>

          {/* Hero Content */}
          <div style={{ position: "relative", zIndex: 10, width: "100%", maxWidth: "720px", margin: "0 auto", textAlign: "center", padding: "0 1.5rem" }}>
            {/* Badge */}
            <motion.div custom={0} variants={fadeUp} initial="hidden" animate="visible"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", marginBottom: "2.5rem", padding: "0.4rem 1rem", borderRadius: "100px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", backdropFilter: "blur(12px)" }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#4A7BF7", display: "inline-block" }} />
              <span style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", letterSpacing: "0.06em", fontWeight: 400 }}>
                AI-Powered B2B Platform · Bangalore
              </span>
            </motion.div>

            {/* Looping Title */}
            <motion.div custom={1} variants={fadeUp} initial="hidden" animate="visible">
              <LoopingHeroText />
            </motion.div>

            {/* Subtitle */}
            <motion.p custom={2} variants={fadeUp} initial="hidden" animate="visible"
              style={{ fontSize: "clamp(0.95rem, 1.5vw, 1.15rem)", color: "rgba(255,255,255,0.35)", lineHeight: 1.75, fontWeight: 300, letterSpacing: "0.02em", maxWidth: "480px", margin: "0 auto 2rem" }}>
              India's next-generation AI-powered B2B platform connecting vendors and retailers.
              Web & mobile — launching soon.
            </motion.p>

            {/* By line */}
            <motion.p custom={3} variants={fadeUp} initial="hidden" animate="visible"
              className="nri-text"
              style={{ fontSize: "0.75rem", letterSpacing: "0.2em", textTransform: "uppercase", fontFamily: "'JetBrains Mono', monospace", marginBottom: "0.75rem" }}>
              By MELA PVT LTD
            </motion.p>

            {/* Platform indicators */}
            <motion.div custom={4} variants={fadeUp} initial="hidden" animate="visible"
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "2rem", marginTop: "0.5rem" }}>
              {[
                { label: "Web App", icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="9" y1="3" x2="9" y2="21" /></svg> },
                { label: "Mobile App", icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5"><rect x="6" y="2" width="12" height="20" rx="2" /><line x1="10" y1="18" x2="14" y2="18" /></svg> },
              ].map((item) => (
                <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "rgba(255,255,255,0.2)", fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 500 }}>
                  {item.icon}
                  {item.label}
                </div>
              ))}
            </motion.div>
          </div>

          {/* Footer */}
          <motion.footer
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 1.8 }}
            style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 20, padding: "1.5rem 2.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.65rem", color: "rgba(255,255,255,0.15)", letterSpacing: "0.1em" }}>
              Bangalore, India
            </span>
            <PulsingDot />
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "0.65rem", color: "rgba(255,255,255,0.15)", letterSpacing: "0.1em" }}>
              © 2026 MELA
            </span>
          </motion.footer>
        </motion.div>
      )}
    </div>
  );
}