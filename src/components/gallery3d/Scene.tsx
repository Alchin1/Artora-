"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Architecture } from "./Architecture";
import { Controls } from "./Controls";
import { useExhibition } from "./exhibition";
import { Lights } from "./Lights";
import { Painting } from "./Painting";
import { useGalleryState, type GalleryStore, type InputState } from "./store";
import { glowTexture } from "./textures";

interface Props {
  store: GalleryStore;
  input: React.RefObject<InputState>;
  reduced: boolean;
  startRoom: number;
  startArtwork: string | null;
}

export function Scene({ store, input, reduced, startRoom, startArtwork }: Props) {
  const { rooms, placements } = useExhibition();
  const room = useGalleryState(store, (s) => s.room);
  const [fontsReady, setFontsReady] = useState(false);
  const loaded = useRef(new Set<string>());
  const glow = useMemo(() => glowTexture(), []);
  useEffect(() => () => glow.dispose(), [glow]);

  useEffect(() => {
    let alive = true;
    document.fonts.ready.then(() => alive && setFontsReady(true));
    return () => {
      alive = false;
    };
  }, []);

  // Progress counts the textures of the room the visitor starts in.
  const onLoaded = useCallback(
    (id: string) => {
      loaded.current.add(id);
      const first = placements.filter((p) => p.room === startRoom);
      const done = first.filter((p) => loaded.current.has(p.artwork.id)).length;
      store.set({ progress: done / first.length, ready: done === first.length });
    },
    [store, startRoom, placements],
  );

  const onSelect = useCallback((id: string) => store.set({ pendingFocus: id }), [store]);
  const near = (i: number) => Math.abs(i - room) <= 1;
  // Paintings are only built for rooms around the visitor (one room further than
  // they can see, so the next room is ready), which keeps large exhibitions light.
  const mounted = (p: (typeof placements)[number]) => Math.abs(p.room - room) <= 2 || p.artwork.id === startArtwork;

  return (
    <>
      <color attach="background" args={["#e8e2d8"]} />
      <fog attach="fog" args={["#e8e2d8", 18, 34]} />
      <Lights placements={placements} store={store} reduced={reduced} />
      <Architecture rooms={rooms} fontsReady={fontsReady} visible={near} />
      {placements.filter(mounted).map((p) => (
        <group key={p.artwork.id} visible={near(p.room)}>
          <Painting
            placement={p}
            active={near(p.room) || p.artwork.id === startArtwork}
            store={store}
            glow={glow}
            fontsReady={fontsReady}
            onLoaded={onLoaded}
            onSelect={onSelect}
          />
        </group>
      ))}
      <Controls
        rooms={rooms}
        placements={placements}
        store={store}
        input={input}
        reduced={reduced}
        startRoom={startRoom}
        startArtwork={startArtwork}
      />
    </>
  );
}

export const toneMapping = THREE.NeutralToneMapping;
