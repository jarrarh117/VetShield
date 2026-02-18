
import React, { useEffect, useRef } from 'react';

const MagicalBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let particles: Particle[] = [];
    let animationFrameId: number;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.scale(dpr, dpr);
    };

    class Particle {
      x: number;
      y: number;
      z: number; // Depth factor
      size: number;
      speedX: number;
      speedY: number;
      color: string;
      opacity: number;
      pulse: number;

      constructor() {
        this.x = Math.random() * window.innerWidth;
        this.y = Math.random() * window.innerHeight;
        this.z = Math.random() * 0.5 + 0.1; // 0.1 is far, 0.6 is near
        this.size = (Math.random() * 2 + 0.5) * (this.z * 2);
        this.speedX = (Math.random() * 0.4 - 0.2) * this.z;
        this.speedY = (Math.random() * 0.4 - 0.2) * this.z;
        this.opacity = (Math.random() * 0.3 + 0.1) * this.z;
        this.pulse = Math.random() * 0.05;
        
        const colors = ['#8b5cf6', '#d946ef', '#3b82f6', '#6366f1', '#ffffff'];
        this.color = colors[Math.floor(Math.random() * colors.length)];
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        
        // Dynamic opacity pulsing
        this.opacity += Math.sin(Date.now() * 0.001 + this.pulse) * 0.002;

        if (this.x > window.innerWidth) this.x = 0;
        else if (this.x < 0) this.x = window.innerWidth;
        
        if (this.y > window.innerHeight) this.y = 0;
        else if (this.y < 0) this.y = window.innerHeight;
      }

      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        // Farther particles are dimmer
        ctx.globalAlpha = Math.max(0.05, Math.min(0.5, this.opacity));
        
        // Add 3D glow only to "closer" particles
        if (this.z > 0.4) {
            ctx.shadowBlur = 10 * this.z;
            ctx.shadowColor = this.color;
        }
        
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
      }
    }

    const init = () => {
      particles = [];
      const area = window.innerWidth * window.innerHeight;
      // Increased density for a richer field
      const particleCount = Math.min(300, Math.floor(area / 6000));
      for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      
      // Professional Deep Gradient
      const grad = ctx.createRadialGradient(
        window.innerWidth / 2, window.innerHeight / 2, 0,
        window.innerWidth / 2, window.innerHeight / 2, Math.max(window.innerWidth, window.innerHeight)
      );
      grad.addColorStop(0, '#0a0f1e');
      grad.addColorStop(0.7, '#020617');
      grad.addColorStop(1, '#000000');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

      // Draw background noise/stars
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      for(let i=0; i<100; i++) {
          ctx.fillRect(Math.random()*window.innerWidth, Math.random()*window.innerHeight, 1, 1);
      }

      particles.forEach((p) => {
        p.update();
        p.draw();
      });
      animationFrameId = requestAnimationFrame(animate);
    };

    window.addEventListener('resize', () => {
      resize();
      init();
    });
    
    resize();
    init();
    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 -z-10 pointer-events-none"
    />
  );
};

export default MagicalBackground;
