"use client";

import { useRef, useState } from "react";
import type { InputState } from "./store";

const RADIUS = 46;

/** On-screen thumbstick for walking on touch devices. */
export function Joystick({ input }: { input: React.RefObject<InputState> }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const origin = useRef<{ id: number; x: number; y: number } | null>(null);

  const update = (x: number, y: number) => {
    const len = Math.hypot(x, y);
    const k = len > RADIUS ? RADIUS / len : 1;
    setKnob({ x: x * k, y: y * k });
    input.current.moveX = (x * k) / RADIUS;
    input.current.moveY = -(y * k) / RADIUS;
  };
  const reset = () => {
    origin.current = null;
    setKnob({ x: 0, y: 0 });
    input.current.moveX = 0;
    input.current.moveY = 0;
  };

  return (
    <div
      role="application"
      aria-label="Movement joystick: drag to walk"
      className="pointer-events-auto relative grid size-32 touch-none select-none place-items-center rounded-full border border-paper/30 bg-ink/25 backdrop-blur-md"
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        const r = e.currentTarget.getBoundingClientRect();
        origin.current = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2 };
        update(e.clientX - origin.current.x, e.clientY - origin.current.y);
      }}
      onPointerMove={(e) => {
        e.stopPropagation();
        if (origin.current?.id === e.pointerId) update(e.clientX - origin.current.x, e.clientY - origin.current.y);
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
    >
      <span
        className="block size-14 rounded-full bg-paper/90 shadow-lg"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}
