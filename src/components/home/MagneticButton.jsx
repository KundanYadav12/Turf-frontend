'use client';
import React, { useRef, useState } from 'react';
import { getEffectiveReduceMotion } from '../common/ReduceMotionToggle';

export default function MagneticButton({ children, className = '', style = {}, ...props }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    if (getEffectiveReduceMotion()) return;
    if (!window.matchMedia?.('(pointer: fine)')?.matches) return;
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
    setOffset({
      x: Math.max(-8, Math.min(8, dx)),
      y: Math.max(-6, Math.min(6, dy))
    });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  return (
    <span
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={className}
      style={{
        display: 'inline-flex',
        transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
        transition: 'transform 0.18s ease-out',
        ...style
      }}
      {...props}
    >
      {children}
    </span>
  );
}

