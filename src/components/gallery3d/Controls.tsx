"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import {
  EYE_HEIGHT,
  isWalkable,
  resolveMove,
  roomIndexAt,
  spawnPoint,
  viewingDistance,
  walkableAreas,
  wallNormal,
  type Placement,
  type RoomPlan,
} from "./layout";
import type { GalleryStore, InputState } from "./store";

const WALK_SPEED = 2.4;
const RUN_SPEED = 4.6;
const LOOK_SENSITIVITY = 0.0022;
const TOUCH_SENSITIVITY = 0.005;
const BASE_FOV = 62;
const MAX_PITCH = 1.2;

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

interface Props {
  rooms: RoomPlan[];
  placements: Placement[];
  store: GalleryStore;
  input: React.RefObject<InputState>;
  reduced: boolean;
  startRoom: number;
  startArtwork: string | null;
}

/**
 * First-person controls: WASD / arrow keys to walk, pointer-lock mouse
 * look on desktop, drag-to-look and a joystick on touch screens, and an
 * "inspect" mode that glides the camera in front of a chosen painting.
 */
export function Controls({ rooms, placements, store, input, reduced, startRoom, startArtwork }: Props) {
  const { camera, gl, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const walk = useMemo(() => walkableAreas(rooms), [rooms]);
  const keys = useRef(new Set<string>());
  const yaw = useRef(0);
  const pitch = useRef(0);
  const velocity = useRef(new THREE.Vector2());
  const bob = useRef(0);
  const saved = useRef<{ pos: THREE.Vector3; yaw: number; pitch: number } | null>(null);
  const inspect = useRef<{ pos: THREE.Vector3; look: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3; pan: THREE.Vector2; limit: THREE.Vector2 } | null>(null);
  const returning = useRef(false);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const center = useMemo(() => new THREE.Vector2(0, 0), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpEuler = useMemo(() => new THREE.Euler(0, 0, 0, "YXZ"), []);
  const tmpMatrix = useMemo(() => new THREE.Matrix4(), []);
  const frameCount = useRef(0);

  const placementById = useMemo(() => new Map(placements.map((p) => [p.artwork.id, p])), [placements]);

  // Initial position.
  useEffect(() => {
    const spawn = spawnPoint(startRoom);
    cam.position.set(...spawn.position);
    yaw.current = spawn.yaw;
    pitch.current = 0;
    cam.fov = BASE_FOV;
    cam.updateProjectionMatrix();
    store.set({ room: startRoom });
    if (startArtwork) store.set({ pendingFocus: startArtwork });
  }, [cam, startRoom, startArtwork, store]);

  // Keyboard.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const s = store.get();
      const k = e.key.toLowerCase();
      if (s.mode === "inspect") {
        if (k === "escape" || k === "backspace") store.set({ exitRequested: true });
        else if (k === "arrowright" || k === "arrowleft") {
          const inRoom = placements.filter((p) => p.room === s.room);
          const i = inRoom.findIndex((p) => p.artwork.id === s.selected);
          const next = inRoom[(i + (k === "arrowright" ? 1 : -1) + inRoom.length) % inRoom.length];
          if (next) store.set({ pendingFocus: next.artwork.id });
        } else if (k === "+" || k === "=") store.set({ zoom: Math.min(4, s.zoom * 1.25) });
        else if (k === "-") store.set({ zoom: Math.max(1, s.zoom / 1.25) });
        else return;
        e.preventDefault();
        return;
      }
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) {
        keys.current.add(k);
        if (k.startsWith("arrow")) e.preventDefault();
      } else if (/^[1-9]$/.test(k) && Number(k) <= rooms.length) {
        store.set({ pendingRoom: Number(k) - 1 });
      } else if (k === "enter" && s.hovered) {
        store.set({ pendingFocus: s.hovered });
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const clear = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [store, placements, rooms.length]);

  // Mouse look (pointer lock), drag-to-look, wheel zoom and click-to-select while locked.
  useEffect(() => {
    const el = gl.domElement;
    let drag: { id: number; x: number; y: number; moved: number } | null = null;

    const onLockChange = () => {
      const locked = document.pointerLockElement === el;
      store.set({ locked });
      if (!locked) keys.current.clear();
    };
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== el || store.get().mode !== "walk") return;
      yaw.current -= e.movementX * LOOK_SENSITIVITY;
      pitch.current = THREE.MathUtils.clamp(pitch.current - e.movementY * LOOK_SENSITIVITY, -MAX_PITCH, MAX_PITCH);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (document.pointerLockElement === el) {
        // Click while locked: select whatever is under the crosshair.
        const hovered = store.get().hovered;
        if (hovered) store.set({ pendingFocus: hovered });
        return;
      }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      const s = store.get();
      if (s.mode === "inspect" && inspect.current) {
        // Pan across the painting when zoomed in.
        const scale = 0.0025 / s.zoom;
        const p = inspect.current.pan;
        p.x = THREE.MathUtils.clamp(p.x - dx * scale, -inspect.current.limit.x, inspect.current.limit.x);
        p.y = THREE.MathUtils.clamp(p.y + dy * scale, -inspect.current.limit.y, inspect.current.limit.y);
        return;
      }
      const sens = e.pointerType === "mouse" ? LOOK_SENSITIVITY * 1.4 : TOUCH_SENSITIVITY;
      yaw.current += dx * sens;
      pitch.current = THREE.MathUtils.clamp(pitch.current + dy * sens, -MAX_PITCH, MAX_PITCH);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (drag?.id === e.pointerId) drag = null;
    };
    const onWheel = (e: WheelEvent) => {
      const s = store.get();
      if (s.mode !== "inspect") return;
      e.preventDefault();
      store.set({ zoom: THREE.MathUtils.clamp(s.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 1, 4) });
    };

    document.addEventListener("pointerlockchange", onLockChange);
    document.addEventListener("mousemove", onMouseMove);
    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      document.removeEventListener("pointerlockchange", onLockChange);
      document.removeEventListener("mousemove", onMouseMove);
      el.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      el.removeEventListener("wheel", onWheel);
    };
  }, [gl, store]);

  function beginInspect(id: string) {
    const pl = placementById.get(id);
    if (!pl) return;
    if (!saved.current) saved.current = { pos: cam.position.clone(), yaw: yaw.current, pitch: pitch.current };
    const n = new THREE.Vector3(...wallNormal(pl.rotationY));
    const right = new THREE.Vector3(0, 1, 0).cross(n).normalize();
    // On wide screens the info panel covers the right of the view: frame the
    // painting in the remaining space by narrowing the aspect and shifting sideways.
    const w = gl.domElement.clientWidth;
    const h = gl.domElement.clientHeight || 1;
    // On small screens a bottom sheet covers roughly the lower half instead.
    const panel = w >= 768 ? Math.min(408, w * 0.4) : 0;
    const sheet = w < 768 ? h * 0.46 : 0;
    const d = viewingDistance(pl.width + 0.3, pl.height + 0.3, BASE_FOV, (w - panel) / (h - sheet)) / (1 - sheet / h);
    const halfHeightAtD = d * Math.tan(((BASE_FOV * Math.PI) / 180) / 2);
    const halfWidthAtD = halfHeightAtD * (w / h);
    const shiftX = (panel / w) * halfWidthAtD;
    const shiftY = (sheet / h) * halfHeightAtD;
    // Moving eye and target right (or down) puts the painting left of (or above) centre.
    const look = new THREE.Vector3(...pl.position).addScaledVector(right, shiftX).addScaledVector(new THREE.Vector3(0, 1, 0), -shiftY);
    const pos = look.clone().addScaledVector(n, d);
    inspect.current = {
      pos,
      look,
      right,
      up: new THREE.Vector3(0, 1, 0),
      pan: new THREE.Vector2(),
      limit: new THREE.Vector2(pl.width / 2, pl.height / 2),
    };
    returning.current = false;
    if (document.pointerLockElement) document.exitPointerLock();
    keys.current.clear();
    store.set({ mode: "inspect", selected: id, zoom: 1, room: pl.room, hovered: null });
  }

  function endInspect() {
    inspect.current = null;
    returning.current = true;
    store.set({ mode: "walk", selected: null, zoom: 1 });
  }

  function teleport(room: number) {
    const spawn = spawnPoint(room);
    inspect.current = null;
    saved.current = null;
    returning.current = false;
    cam.position.set(...spawn.position);
    yaw.current = spawn.yaw;
    pitch.current = 0;
    store.set({ mode: "walk", selected: null, zoom: 1, room });
  }

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = store.get();
    const ease = reduced ? 1 : 1 - Math.exp(-dt * 5);

    // Commands from the HUD.
    if (s.pendingRoom !== null) {
      const room = s.pendingRoom;
      store.set({ pendingRoom: null });
      if (reduced) teleport(room);
      else {
        store.set({ fading: true });
        window.setTimeout(() => {
          teleport(room);
          store.set({ fading: false });
        }, 320);
      }
    }
    if (s.pendingFocus) {
      const id = s.pendingFocus;
      store.set({ pendingFocus: null });
      beginInspect(id);
    }
    if (s.exitRequested) {
      store.set({ exitRequested: false });
      if (s.mode === "inspect") endInspect();
    }

    // Field of view drives the zoom.
    const targetFov = s.mode === "inspect" ? BASE_FOV / s.zoom : BASE_FOV;
    if (Math.abs(cam.fov - targetFov) > 0.01) {
      cam.fov += (targetFov - cam.fov) * ease;
      cam.updateProjectionMatrix();
    }

    if (s.mode === "inspect" && inspect.current) {
      const ins = inspect.current;
      const pos = ins.pos.clone().addScaledVector(ins.right, ins.pan.x).addScaledVector(ins.up, ins.pan.y);
      const look = ins.look.clone().addScaledVector(ins.right, ins.pan.x).addScaledVector(ins.up, ins.pan.y);
      cam.position.lerp(pos, ease);
      tmpMatrix.lookAt(cam.position, look, ins.up);
      tmpQuat.setFromRotationMatrix(tmpMatrix);
      cam.quaternion.slerp(tmpQuat, ease);
      return;
    }

    if (returning.current && saved.current) {
      cam.position.lerp(saved.current.pos, ease);
      yaw.current = saved.current.yaw;
      pitch.current = saved.current.pitch;
      if (cam.position.distanceTo(saved.current.pos) < 0.02) {
        returning.current = false;
        saved.current = null;
      }
    }

    // Walking.
    const k = keys.current;
    const fwd = (k.has("w") || k.has("arrowup") ? 1 : 0) - (k.has("s") || k.has("arrowdown") ? 1 : 0) + (input.current?.moveY ?? 0);
    const strafe = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0) + (input.current?.moveX ?? 0);
    const speed = k.has("shift") ? RUN_SPEED : WALK_SPEED;
    const len = Math.hypot(fwd, strafe);
    const want = new THREE.Vector2();
    if (len > 0.01) {
      const scale = Math.min(1, len) / len;
      const sin = Math.sin(yaw.current);
      const cos = Math.cos(yaw.current);
      // Forward is -Z rotated by yaw; strafe is +X rotated by yaw.
      want.set((-sin * fwd + cos * strafe) * scale * speed, (-cos * fwd - sin * strafe) * scale * speed);
    }
    velocity.current.lerp(want, 1 - Math.exp(-dt * 10));
    if (velocity.current.lengthSq() > 1e-5 && !returning.current) {
      const [x, z] = resolveMove(cam.position.x, cam.position.z, velocity.current.x * dt, velocity.current.y * dt, walk);
      cam.position.x = x;
      cam.position.z = z;
      if (!reduced) bob.current += velocity.current.length() * dt * 2.2;
    }
    if (!isWalkable(cam.position.x, cam.position.z, walk) && !returning.current) {
      // Safety net: never leave the visitor stuck in a wall.
      const spawn = spawnPoint(roomIndexAt(cam.position.z, rooms.length));
      cam.position.set(...spawn.position);
    }
    cam.position.y = EYE_HEIGHT + (reduced ? 0 : Math.sin(bob.current * Math.PI) * 0.025);

    tmpEuler.set(pitch.current, yaw.current, 0, "YXZ");
    tmpQuat.setFromEuler(tmpEuler);
    cam.quaternion.slerp(tmpQuat, returning.current ? ease : 1);

    const room = roomIndexAt(cam.position.z, rooms.length);
    if (room !== s.room) store.set({ room });
    if (frameCount.current % 6 === 0) {
      const p = s.player;
      if (Math.abs(p.x - cam.position.x) + Math.abs(p.z - cam.position.z) + Math.abs(p.yaw - yaw.current) > 0.02)
        store.set({ player: { x: cam.position.x, z: cam.position.z, yaw: yaw.current } });
    }

    // Crosshair picking while the pointer is locked (every other frame).
    frameCount.current++;
    if (s.locked && frameCount.current % 2 === 0) {
      raycaster.setFromCamera(center, cam);
      raycaster.far = 9;
      const hit = raycaster.intersectObjects(scene.children, true).find((h) => h.object.userData.artworkId || h.object.type === "Mesh");
      const id = (hit?.object.userData.artworkId as string | undefined) ?? null;
      if (id !== s.hovered) store.set({ hovered: id });
    } else if (!s.locked && s.hovered) {
      store.set({ hovered: null });
    }
  });

  return null;
}
