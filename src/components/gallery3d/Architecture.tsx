"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { DOOR_H, DOOR_W, DOOR_X, ROOM_D, ROOM_W, WALL_H, WALL_T, type RoomPlan } from "./layout";
import { floorTexture, wallTextTexture } from "./textures";

interface Segment {
  /** Centre x and width along the wall. */
  x: number;
  w: number;
  y: number;
  h: number;
}

/** Splits a wall into solid segments around an optional doorway. */
function wallSegments(hasDoor: boolean): Segment[] {
  if (!hasDoor) return [{ x: 0, w: ROOM_W, y: WALL_H / 2, h: WALL_H }];
  const doorL = DOOR_X - DOOR_W / 2;
  const doorR = DOOR_X + DOOR_W / 2;
  return [
    { x: (-ROOM_W / 2 + doorL) / 2, w: doorL + ROOM_W / 2, y: WALL_H / 2, h: WALL_H },
    { x: (doorR + ROOM_W / 2) / 2, w: ROOM_W / 2 - doorR, y: WALL_H / 2, h: WALL_H },
    { x: DOOR_X, w: DOOR_W, y: (DOOR_H + WALL_H) / 2, h: WALL_H - DOOR_H },
  ];
}

function useWallMaterial(color: string) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.92 }), [color]);
  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

function Room({ room, floorMap, fontsReady, next }: { room: RoomPlan; floorMap: THREE.Texture; fontsReady: boolean; next?: RoomPlan }) {
  const wall = useWallMaterial(room.collection.wall);
  const cz = room.zFront - ROOM_D / 2;
  const front = wallSegments(room.hasFrontDoor);
  const back = wallSegments(room.hasBackDoor);

  // Room introduction on the wall facing the entrance (front wall, inner side),
  // and the next room's name above the doorway.
  const intro = useMemo(
    () =>
      fontsReady
        ? wallTextTexture(room.collection.subtitle, room.collection.title, room.collection.description)
        : null,
    [fontsReady, room.collection],
  );
  const sign = useMemo(
    () => (fontsReady && next ? wallTextTexture(`Next · ${next.collection.subtitle}`, next.collection.title, "") : null),
    [fontsReady, next],
  );
  useEffect(() => () => intro?.dispose(), [intro]);
  useEffect(() => () => sign?.dispose(), [sign]);

  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, cz]} receiveShadow>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshStandardMaterial map={floorMap} roughness={0.45} metalness={0.02} />
      </mesh>

      {/* Ceiling with two skylights */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, WALL_H, cz]}>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshStandardMaterial color="#f4f1ea" roughness={1} />
      </mesh>
      {[-ROOM_D / 4, ROOM_D / 4].map((dz) => (
        <mesh key={dz} rotation={[Math.PI / 2, 0, 0]} position={[0, WALL_H - 0.01, cz + dz]} name="skylight">
          <planeGeometry args={[ROOM_W * 0.55, ROOM_D * 0.22]} />
          <meshBasicMaterial color="#fffaf0" toneMapped={false} />
        </mesh>
      ))}

      {/* Side walls */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (ROOM_W / 2 + WALL_T / 2), WALL_H / 2, cz]} material={wall}>
            <boxGeometry args={[WALL_T, WALL_H, ROOM_D]} />
          </mesh>
          <mesh position={[side * (ROOM_W / 2 - 0.015), 0.06, cz]}>
            <boxGeometry args={[0.03, 0.12, ROOM_D]} />
            <meshStandardMaterial color="#3d3833" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Front & back walls, split around doorways */}
      {front.map((s, i) => (
        <mesh key={`f${i}`} position={[s.x, s.y, room.zFront - WALL_T / 2]} material={wall}>
          <boxGeometry args={[s.w, s.h, WALL_T]} />
        </mesh>
      ))}
      {back.map((s, i) => (
        <mesh key={`b${i}`} position={[s.x, s.y, room.zBack + WALL_T / 2]} material={wall}>
          <boxGeometry args={[s.w, s.h, WALL_T]} />
        </mesh>
      ))}

      {intro && (
        <mesh position={[-2.6, 2.1, room.zFront - WALL_T - 0.02]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[4.2, 2.1]} />
          <meshBasicMaterial map={intro} transparent toneMapped={false} />
        </mesh>
      )}
      {sign && (
        <mesh position={[DOOR_X + 0.05, DOOR_H + 0.55, room.zBack + WALL_T + 0.02]}>
          <planeGeometry args={[2.2, 1.1]} />
          <meshBasicMaterial map={sign} transparent toneMapped={false} />
        </mesh>
      )}

      {/* Bench */}
      <group position={[(room.bench.minX + room.bench.maxX) / 2, 0, cz]}>
        <mesh position={[0, 0.44, 0]}>
          <boxGeometry args={[room.bench.maxX - room.bench.minX, 0.07, room.bench.maxZ - room.bench.minZ]} />
          <meshStandardMaterial color="#8a6a4a" roughness={0.5} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * ((room.bench.maxX - room.bench.minX) / 2 - 0.2), 0.2, 0]}>
            <boxGeometry args={[0.08, 0.4, room.bench.maxZ - room.bench.minZ - 0.08]} />
            <meshStandardMaterial color="#2b2724" roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function Architecture({ rooms, fontsReady, visible }: { rooms: RoomPlan[]; fontsReady: boolean; visible: (i: number) => boolean }) {
  const floorMap = useMemo(() => {
    const t = floorTexture();
    t.repeat.set(2.2, 2.6);
    return t;
  }, []);
  useEffect(() => () => floorMap.dispose(), [floorMap]);

  return (
    <>
      {rooms.map((room, i) => (
        <group key={room.collection.id} visible={visible(i)}>
          <Room room={room} floorMap={floorMap} fontsReady={fontsReady} next={rooms[i + 1]} />
        </group>
      ))}
    </>
  );
}
