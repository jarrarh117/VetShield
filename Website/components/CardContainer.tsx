
import React, { useState, useRef, useEffect } from 'react';

interface CardContainerProps {
  children: React.ReactNode;
}

const CardContainer: React.FC<CardContainerProps> = ({ children }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rotate, setRotate] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // Calculate rotation based on cursor position relative to center
    // Max 5 degrees rotation for subtle professional effect
    const rotateX = (y - centerY) / 25; 
    const rotateY = (centerX - x) / 25;
    
    setRotate({ x: rotateX, y: rotateY });
  };

  const handleMouseLeave = () => {
    setRotate({ x: 0, y: 0 });
  };

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ 
        transform: `perspective(1000px) rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)`,
        transition: 'transform 0.1s ease-out'
      }}
      className="relative w-full p-[2px] rounded-[2.5rem] overflow-hidden group shadow-2xl transition-all duration-500"
    >
      {/* 3D Light Reflection Layer */}
      <div 
        className="absolute inset-0 z-10 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{
            background: `radial-gradient(circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(255,255,255,0.08) 0%, transparent 80%)`,
        }}
      ></div>

      {/* Animated Gradient Border */}
      <div className="absolute inset-0 bg-gradient-to-tr from-violet-600/40 via-fuchsia-500/30 to-indigo-400/40 animate-gradient-slow opacity-30 group-hover:opacity-100 transition-opacity duration-1000"></div>
      
      {/* Main Premium Glass Body */}
      <div className="relative bg-[#0a0f1e]/85 backdrop-blur-[40px] rounded-[calc(2.5rem-2px)] p-8 sm:p-12 border border-white/10 shadow-[inset_0_0_20px_rgba(255,255,255,0.02)]">
        {children}
      </div>

      <style>{`
        @keyframes gradient-slow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient-slow {
          background-size: 200% 200%;
          animation: gradient-slow 8s ease infinite;
        }
      `}</style>
    </div>
  );
};

export default CardContainer;
