import { describe, expect, it } from "vitest";
import { artworks, collections } from "@/lib/data";
import {
  DOOR_W,
  DOOR_X,
  ROOM_D,
  ROOM_W,
  WALL_H,
  hangRoom,
  isWalkable,
  pictureSize,
  planRooms,
  resolveMove,
  roomIndexAt,
  spawnPoint,
  viewingDistance,
  walkableAreas,
} from "./layout";

const rooms = planRooms(collections);
const placements = rooms.flatMap((r) => hangRoom(artworks.filter((a) => a.collection === r.collection.id), r));
const walk = walkableAreas(rooms);

describe("3D gallery layout", () => {
  it("hangs every artwork exactly once", () => {
    expect(placements).toHaveLength(artworks.length);
    expect(new Set(placements.map((p) => p.artwork.id)).size).toBe(artworks.length);
  });

  it("keeps every picture on its wall, within the room and below the ceiling", () => {
    for (const p of placements) {
      const room = rooms[p.room];
      const [x, y, z] = p.position;
      expect(y + p.height / 2).toBeLessThan(WALL_H - 0.3);
      expect(y - p.height / 2).toBeGreaterThan(0.4);
      expect(z).toBeLessThanOrEqual(room.zFront);
      expect(z).toBeGreaterThanOrEqual(room.zBack);
      if (p.wall === "back") {
        // Never overlaps the doorway.
        expect(x + p.width / 2).toBeLessThan(DOOR_X - DOOR_W / 2);
        expect(x - p.width / 2).toBeGreaterThan(-ROOM_W / 2);
      } else {
        expect(Math.abs(x)).toBeCloseTo(ROOM_W / 2, 0);
        expect(Math.abs(z - room.zFront)).toBeGreaterThan(p.width / 2);
        expect(Math.abs(z - room.zBack)).toBeGreaterThan(p.width / 2);
      }
    }
  });

  it("does not let pictures on the same wall overlap", () => {
    for (const room of rooms) {
      for (const wall of ["left", "right"] as const) {
        const onWall = placements.filter((p) => p.room === room.index && p.wall === wall).sort((a, b) => a.position[2] - b.position[2]);
        for (let i = 1; i < onWall.length; i++) {
          const gap = onWall[i].position[2] - onWall[i - 1].position[2];
          expect(gap).toBeGreaterThan((onWall[i].width + onWall[i - 1].width) / 2);
        }
      }
    }
  });

  it("clamps very small and very large works to a readable size", () => {
    for (const a of artworks) {
      const { width, height } = pictureSize(a);
      expect(height).toBeGreaterThanOrEqual(0.5 - 1e-9);
      expect(width).toBeLessThanOrEqual(3.4 + 1e-9);
    }
  });

  it("spawns the visitor on walkable floor in every room", () => {
    rooms.forEach((r) => {
      const { position } = spawnPoint(r.index);
      expect(isWalkable(position[0], position[2], walk)).toBe(true);
      expect(roomIndexAt(position[2], rooms.length)).toBe(r.index);
    });
  });

  it("stops the visitor at walls and benches but lets them through doorways", () => {
    // Walking into the left wall stops the visitor at arm's length from it.
    const [xBlocked] = resolveMove(-5.5, -5, -1, 0, walk);
    expect(xBlocked).toBeGreaterThanOrEqual(-ROOM_W / 2 + 0.35);
    expect(xBlocked).toBeLessThan(-5.5);
    // Walking through the back wall away from the door is blocked, even with a large step…
    const [, zBlocked] = resolveMove(-3, -ROOM_D + 0.6, 0, -2, walk);
    expect(zBlocked).toBeGreaterThan(-ROOM_D + 0.1);
    expect(roomIndexAt(zBlocked, rooms.length)).toBe(0);
    // …but through the doorway the visitor reaches the next room.
    let [x, z] = [DOOR_X, -ROOM_D + 1];
    for (let i = 0; i < 20; i++) [x, z] = resolveMove(x, z, 0, -0.1, walk);
    expect(roomIndexAt(z, rooms.length)).toBe(1);
    // The bench is solid.
    const bench = rooms[0].bench;
    expect(isWalkable((bench.minX + bench.maxX) / 2, (bench.minZ + bench.maxZ) / 2, walk)).toBe(false);
  });

  it("slides along walls instead of stopping dead", () => {
    // Moving diagonally into the left wall keeps the forward component.
    const [x, z] = resolveMove(-5.6, -5, -0.5, -0.5, walk);
    expect(x).toBeGreaterThanOrEqual(-ROOM_W / 2 + 0.35);
    expect(z).toBeCloseTo(-5.5, 5);
  });

  it("chooses a viewing distance that fits the whole picture in view", () => {
    const d = viewingDistance(3, 2, 62, 16 / 9);
    const vHalf = Math.tan((31 * Math.PI) / 180) * d;
    expect(vHalf).toBeGreaterThan(1);
    expect(viewingDistance(0.2, 0.2, 62, 1)).toBeGreaterThanOrEqual(0.9);
  });
});
