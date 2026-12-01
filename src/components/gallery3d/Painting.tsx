"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import type { Placement } from "./layout";
import { useGalleryState, type GalleryStore } from "./store";
import { labelTexture } from "./textures";
import { useExhibition } from "./exhibition";

interface Props {
  placement: Placement;
  /** Load the full texture (rooms near the visitor only). */
  active: boolean;
  store: GalleryStore;
  glow: THREE.Texture;
  fontsReady: boolean;
  onLoaded: (id: string) => void;
  onSelect: (id: string) => void;
}

const loader = new THREE.TextureLoader();

/** Frame styles by period: gilt for old masters, dark wood, black, and pale wood with a mat for prints. */
function frameStyle(p: Placement) {
  const { artwork } = p;
  if (artwork.type === "Print") return { color: "#c8b597", metalness: 0, roughness: 0.6, border: 0.035, mat: 0.09 };
  if (artwork.era === "Old Masters") return { color: "#a8834c", metalness: 0.75, roughness: 0.35, border: 0.11, mat: 0 };
  if (artwork.era === "19th Century") return { color: "#3a2a1f", metalness: 0.1, roughness: 0.55, border: 0.08, mat: 0 };
  return { color: "#1f1d1a", metalness: 0.05, roughness: 0.5, border: 0.05, mat: 0 };
}

export function Painting({ placement, active, store, glow, fontsReady, onLoaded, onSelect }: Props) {
  const { artwork, width, height, position, rotationY } = placement;
  const gl = useThree((s) => s.gl);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [hiRes, setHiRes] = useState<THREE.Texture | null>(null);
  const selected = useGalleryState(store, (s) => s.selected === artwork.id);
  const [hovered, setHovered] = useState(false);
  const canvasRef = useRef<THREE.Mesh>(null);
  const style = frameStyle(placement);
  const { artistName } = useExhibition();

  // Lazily load the artwork texture once the visitor is nearby.
  useEffect(() => {
    if (!active || texture) return;
    let cancelled = false;
    loader.load(
      artwork.texture,
      (tex) => {
        if (cancelled) return tex.dispose();
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
        setTexture(tex);
        onLoaded(artwork.id);
      },
      undefined,
      () => {
        // Keep the placeholder colour; count it as loaded so the gallery still opens.
        if (!cancelled) onLoaded(artwork.id);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [active, texture, artwork.texture, artwork.id, gl, onLoaded]);

  useEffect(() => () => texture?.dispose(), [texture]);

  // While a work is being inspected, swap in the sharper page-quality image.
  useEffect(() => {
    if (!selected || hiRes) return;
    let cancelled = false;
    loader.load(artwork.image, (tex) => {
      if (cancelled) return tex.dispose();
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());
      setHiRes(tex);
    });
    return () => {
      cancelled = true;
    };
  }, [selected, hiRes, artwork.image, gl]);
  useEffect(() => () => hiRes?.dispose(), [hiRes]);
  const shown = hiRes ?? texture;

  const label = useMemo(() => {
    if (!fontsReady) return null;
    return labelTexture({
      title: artwork.shortTitle,
      artist: artistName(artwork.artistId),
      date: artwork.dateDisplay,
      medium: artwork.medium,
    });
  }, [fontsReady, artwork, artistName]);
  useEffect(() => () => label?.dispose(), [label]);

  const outerW = width + (style.border + style.mat) * 2;
  const outerH = height + (style.border + style.mat) * 2;
  const depth = 0.05;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    // Ignore clicks that were really drags (look-around on touch / mouse).
    if (e.delta > 6 || store.get().locked) return;
    e.stopPropagation();
    onSelect(artwork.id);
  };

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Wash of light on the wall */}
      <mesh position={[0, 0.1, -0.015]} renderOrder={1}>
        <planeGeometry args={[outerW * 1.9, outerH * 1.9]} />
        <meshBasicMaterial map={glow} transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>

      {/* Frame */}
      <mesh position={[0, 0, depth / 2]}>
        <boxGeometry args={[outerW, outerH, depth]} />
        <meshStandardMaterial color={style.color} metalness={style.metalness} roughness={style.roughness} />
      </mesh>
      {style.mat > 0 && (
        <mesh position={[0, 0, depth + 0.001]}>
          <planeGeometry args={[width + style.mat * 2, height + style.mat * 2]} />
          <meshStandardMaterial color="#f6f2ea" roughness={0.95} />
        </mesh>
      )}

      {/* The picture itself */}
      <mesh
        ref={canvasRef}
        name={`artwork:${artwork.id}`}
        userData={{ artworkId: artwork.id }}
        position={[0, 0, depth + 0.002]}
        onClick={handleClick}
        onPointerOver={(e) => {
          if (store.get().locked) return;
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "";
        }}
      >
        <planeGeometry args={[width, height]} />
        {shown ? (
          // Distinct keys: swapping materials in place would reset the base colour to black.
          <meshStandardMaterial
            key="texture"
            color="#ffffff"
            map={shown}
            roughness={0.82}
            metalness={0}
            emissive="#ffffff"
            emissiveMap={shown}
            emissiveIntensity={hovered ? 0.16 : 0.08}
          />
        ) : (
          <meshStandardMaterial key="placeholder" color={artwork.dominantColor} roughness={0.9} />
        )}
      </mesh>

      {/* Wall label */}
      {label && (
        <mesh position={[outerW / 2 + 0.32, Math.min(0, 1.32 - position[1]), 0.012]}>
          <planeGeometry args={[0.36, 0.205]} />
          <meshStandardMaterial map={label} roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}
