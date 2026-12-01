"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { WALL_H, wallNormal, type Placement } from "./layout";
import type { GalleryStore, Lighting } from "./store";

const SPOTS = 5; // a fixed count avoids shader recompiles when rooms change

const presets: Record<Lighting, { hemi: number; sky: string; ground: string; ambient: number; spot: number; spotColor: string; bg: string }> = {
  gallery: { hemi: 1.7, sky: "#fff8ee", ground: "#9a8d7a", ambient: 0.6, spot: 30, spotColor: "#fff0dc", bg: "#e8e2d8" },
  daylight: { hemi: 2.6, sky: "#ffffff", ground: "#c4beb2", ambient: 0.9, spot: 10, spotColor: "#ffffff", bg: "#eef0f0" },
  evening: { hemi: 0.28, sky: "#ffd9b0", ground: "#3a3028", ambient: 0.08, spot: 38, spotColor: "#ffcf9a", bg: "#2a241f" },
};

/**
 * Ambient light that eases between presets, and a rig of spotlights
 * that follows the visitor from room to room.
 */
export function Lights({ placements, store, reduced }: { placements: Placement[]; store: GalleryStore; reduced: boolean }) {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const spots = useRef<(THREE.SpotLight | null)[]>([]);
  const targets = useMemo(() => Array.from({ length: SPOTS }, () => new THREE.Object3D()), []);
  const lastRoom = useRef(-1);
  const fadeIn = useRef(0);
  const tmp = useMemo(() => ({ sky: new THREE.Color(), ground: new THREE.Color(), spot: new THREE.Color(), bg: new THREE.Color() }), []);

  useFrame((state, dt) => {
    const { lighting, room } = store.get();
    const p = presets[lighting];
    const k = 1 - Math.exp(-dt * 3);

    if (hemi.current) {
      hemi.current.intensity += (p.hemi - hemi.current.intensity) * k;
      hemi.current.color.lerp(tmp.sky.set(p.sky), k);
      hemi.current.groundColor.lerp(tmp.ground.set(p.ground), k);
    }
    if (ambient.current) ambient.current.intensity += (p.ambient - ambient.current.intensity) * k;
    if (state.scene.background instanceof THREE.Color) state.scene.background.lerp(tmp.bg.set(p.bg), k);
    if (state.scene.fog instanceof THREE.Fog) state.scene.fog.color.copy(state.scene.background as THREE.Color);

    // Re-aim the spotlights when the visitor enters a new room, then fade them up.
    if (room !== lastRoom.current) {
      lastRoom.current = room;
      fadeIn.current = reduced ? 1 : 0;
      const inRoom = placements.filter((pl) => pl.room === room);
      spots.current.forEach((s, i) => {
        const pl = inRoom[i];
        if (!s) return;
        if (!pl) {
          s.visible = false;
          return;
        }
        const [nx, , nz] = wallNormal(pl.rotationY);
        s.position.set(pl.position[0] + nx * 1.7, WALL_H - 0.15, pl.position[2] + nz * 1.7);
        targets[i].position.set(...pl.position);
        targets[i].updateMatrixWorld();
        const reach = Math.max(pl.width, pl.height) * 0.62 + 0.3;
        s.angle = Math.min(0.75, Math.atan(reach / s.position.distanceTo(targets[i].position)) + 0.08);
        s.visible = true;
      });
    }
    fadeIn.current = Math.min(1, fadeIn.current + dt * 0.8);
    for (const s of spots.current) {
      if (!s) continue;
      s.intensity = p.spot * fadeIn.current * fadeIn.current;
      s.color.lerp(tmp.spot.set(p.spotColor), k);
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={["#fff6ea", "#8f826f", 1]} />
      <ambientLight ref={ambient} intensity={0.3} />
      {targets.map((t, i) => (
        <group key={i}>
          <primitive object={t} />
          <spotLight
            ref={(el) => {
              spots.current[i] = el;
            }}
            target={t}
            penumbra={0.65}
            decay={2}
            distance={0}
            intensity={0}
          />
        </group>
      ))}
    </>
  );
}
