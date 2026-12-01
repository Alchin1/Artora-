import type { Artwork, Collection } from "@/lib/types";

/**
 * Architecture and hanging plan for the 3D exhibition.
 *
 * Rooms are laid out in a row along the -Z axis. Each room is
 * ROOM_W wide and ROOM_D deep; neighbouring rooms connect through a
 * doorway set towards the right-hand side of the shared wall, which
 * leaves the left of each back wall free for the room's largest work.
 * All units are metres.
 */
export const ROOM_W = 12;
export const ROOM_D = 14;
export const WALL_H = 4.6;
/** Thickness of each room's end walls (they sit inside the room they belong to). */
export const WALL_T = 0.1;
export const DOOR_W = 2.6;
export const DOOR_H = 3.3;
export const DOOR_X = 3.6;
export const EYE_HEIGHT = 1.6;
export const HANG_HEIGHT = 1.55;
/** Collision radius of the visitor. */
export const BODY_RADIUS = 0.35;

export type Wall = "left" | "right" | "back";

export interface Placement {
  artwork: Artwork;
  room: number;
  wall: Wall;
  /** Centre of the picture surface. */
  position: [number, number, number];
  /** Rotation about Y so the picture faces into the room. */
  rotationY: number;
  /** Picture size in metres (excluding frame). */
  width: number;
  height: number;
}

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomPlan {
  index: number;
  collection: Collection;
  zFront: number;
  zBack: number;
  hasFrontDoor: boolean;
  hasBackDoor: boolean;
  bench: Rect;
}

export const roomFront = (i: number) => -i * ROOM_D;
export const roomBack = (i: number) => -(i + 1) * ROOM_D;
export const roomCenterZ = (i: number) => roomFront(i) - ROOM_D / 2;

/** Physical picture size, clamped so tiny prints stay legible and huge canvases fit. */
export function pictureSize(art: Artwork) {
  let height = art.sizeCm.height / 100;
  // Works on paper are small; show them a little larger so they read from a distance.
  if (art.type === "Print") height *= 1.6;
  height = Math.min(Math.max(height, 0.5), 2.3);
  let width = height * art.aspect;
  if (width > 3.4) {
    width = 3.4;
    height = width / art.aspect;
  }
  return { width, height };
}

export function planRooms(collections: Collection[]): RoomPlan[] {
  return collections.map((collection, index) => {
    const zFront = roomFront(index);
    const zBack = roomBack(index);
    const cz = zFront - ROOM_D / 2;
    return {
      index,
      collection,
      zFront,
      zBack,
      hasFrontDoor: index > 0,
      hasBackDoor: index < collections.length - 1,
      bench: { minX: -2.4, maxX: 0.4, minZ: cz - 0.3, maxZ: cz + 0.3 },
    };
  });
}

/**
 * Hangs a room's works: the widest goes on the back wall, the rest
 * alternate between the left and right walls.
 */
export function hangRoom(works: Artwork[], room: RoomPlan): Placement[] {
  const sorted = [...works].sort((a, b) => pictureSize(b).width - pictureSize(a).width);
  const [hero, ...rest] = sorted;
  const placements: Placement[] = [];
  const y = (h: number) => Math.max(HANG_HEIGHT, h / 2 + 0.75);

  if (hero) {
    const size = pictureSize(hero);
    // Centre the hero on the solid stretch of wall left of the door.
    const spanMax = room.hasBackDoor ? DOOR_X - DOOR_W / 2 : ROOM_W / 2;
    const x = (-ROOM_W / 2 + spanMax) / 2;
    placements.push({
      artwork: hero,
      room: room.index,
      wall: "back",
      position: [x, y(size.height), room.zBack + WALL_T + 0.03],
      rotationY: 0,
      ...size,
    });
  }

  const left = rest.filter((_, i) => i % 2 === 0);
  const right = rest.filter((_, i) => i % 2 === 1);
  for (const [side, list] of [
    ["left", left],
    ["right", right],
  ] as const) {
    list.forEach((art, i) => {
      const size = pictureSize(art);
      const t = (i + 1) / (list.length + 1);
      const z = room.zFront - ROOM_D * t;
      const x = side === "left" ? -ROOM_W / 2 + 0.03 : ROOM_W / 2 - 0.03;
      placements.push({
        artwork: art,
        room: room.index,
        wall: side,
        position: [x, y(size.height), z],
        rotationY: side === "left" ? Math.PI / 2 : -Math.PI / 2,
        ...size,
      });
    });
  }
  return placements;
}

/** Unit vector pointing out of the wall, into the room. */
export function wallNormal(rotationY: number): [number, number, number] {
  return [Math.sin(rotationY), 0, Math.cos(rotationY)];
}

/** Floor areas the visitor may stand on. */
export function walkableAreas(rooms: RoomPlan[]) {
  const r = BODY_RADIUS;
  const areas: Rect[] = rooms.map((room) => ({
    minX: -ROOM_W / 2 + r,
    maxX: ROOM_W / 2 - r,
    // End walls sit inside the room, so keep clear of their inner faces.
    minZ: room.zBack + WALL_T + r,
    maxZ: room.zFront - WALL_T - r,
  }));
  for (const room of rooms) {
    if (!room.hasBackDoor) continue;
    areas.push({
      minX: DOOR_X - DOOR_W / 2 + r,
      maxX: DOOR_X + DOOR_W / 2 - r,
      minZ: room.zBack - 0.6,
      maxZ: room.zBack + 0.6,
    });
  }
  const obstacles = rooms.map((room) => ({
    minX: room.bench.minX - r,
    maxX: room.bench.maxX + r,
    minZ: room.bench.minZ - r,
    maxZ: room.bench.maxZ + r,
  }));
  return { areas, obstacles };
}

const inside = (rect: Rect, x: number, z: number) =>
  x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ;

export function isWalkable(x: number, z: number, walk: ReturnType<typeof walkableAreas>) {
  return walk.areas.some((a) => inside(a, x, z)) && !walk.obstacles.some((o) => inside(o, x, z));
}

const MAX_STEP = 0.1;

function step(x: number, z: number, dx: number, dz: number, walk: ReturnType<typeof walkableAreas>): [number, number] {
  if (isWalkable(x + dx, z + dz, walk)) return [x + dx, z + dz];
  if (isWalkable(x + dx, z, walk)) return [x + dx, z];
  if (isWalkable(x, z + dz, walk)) return [x, z + dz];
  return [x, z];
}

/**
 * Moves from (x, z) by (dx, dz), sliding along walls instead of stopping
 * dead. Long moves (a slow frame, a fast run) are split into short steps
 * so the visitor can never tunnel through a wall.
 */
export function resolveMove(
  x: number,
  z: number,
  dx: number,
  dz: number,
  walk: ReturnType<typeof walkableAreas>,
): [number, number] {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / MAX_STEP));
  let pos: [number, number] = [x, z];
  for (let i = 0; i < steps; i++) pos = step(pos[0], pos[1], dx / steps, dz / steps, walk);
  return pos;
}

export function roomIndexAt(z: number, roomCount: number) {
  return Math.min(roomCount - 1, Math.max(0, Math.floor(-z / ROOM_D)));
}

/** Where to stand to see a picture comfortably, given the camera's vertical FOV (degrees) and aspect. */
export function viewingDistance(width: number, height: number, fovDeg: number, aspect: number, fill = 0.78) {
  const vFov = (fovDeg * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const byHeight = height / 2 / Math.tan(vFov / 2) / fill;
  const byWidth = width / 2 / Math.tan(hFov / 2) / fill;
  return Math.max(byHeight, byWidth, 0.9);
}

export const spawnPoint = (room: number): { position: [number, number, number]; yaw: number } => ({
  position: [1.4, EYE_HEIGHT, roomFront(room) - 1.6],
  yaw: 0,
});
