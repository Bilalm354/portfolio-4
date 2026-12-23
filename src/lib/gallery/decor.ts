import { DOOR, type Room, type RoomId, type Vec3 } from "./exhibits";

/**
 * Everything in the rooms that is not an exhibit: skylights, windows, plants and a few people
 * walking about. Laid out here with no 3D code, so tests can check none of it gets in the way.
 */

export interface Skylight {
  x: number;
  z: number;
  width: number;
  depth: number;
}

export interface Window {
  /** Centre of the glass. */
  position: Vec3;
  /** Which way it faces, into the room (radians about the y axis). */
  rotationY: number;
  width: number;
  height: number;
}

export interface Plant {
  x: number;
  z: number;
  /** Roughly its height, in metres. */
  size: number;
}

/** Someone strolling between two points and back, pausing at each end. */
export interface Walker {
  room: RoomId;
  from: [number, number];
  to: [number, number];
  /** Body colour: soft, quiet tones. */
  color: string;
  /** Seconds into the loop it starts, so people don't move in step. */
  phase: number;
}

export interface Decor {
  skylights: Skylight[];
  windows: Window[];
  plants: Plant[];
  walkers: Walker[];
}

const PEOPLE = ["#b9c4d8", "#d8cbb6", "#9fb0cc", "#c8d3c4"];

export function skylightsFor(room: Room): Skylight[] {
  const [x0, x1] = room.x;
  const [z0, z1] = room.z;
  const xs = room.id === "lobby" ? [x0 + (x1 - x0) / 4, (x0 + x1) / 2, x1 - (x1 - x0) / 4] : [(x0 + x1) / 2];
  const spots: Skylight[] = [];
  for (let z = z1 - 4; z > z0 + 2.5; z -= 6.5) {
    for (const x of xs) spots.push({ x, z, width: 3, depth: 4 });
  }
  return spots;
}

export function buildDecor(rooms: Room[]): Decor {
  const lobby = rooms.find((r) => r.id === "lobby")!;
  const sideRooms = rooms.filter((r) => r.id !== "lobby");
  const [lx0, lx1] = lobby.x;
  const [, lz1] = lobby.z;

  const windows: Window[] = [
    // Two tall windows down each side of the lobby.
    ...[lz1 * 0.3, lz1 * 0.7].flatMap((z) => [
      { position: [lx0 + 0.01, 2.8, z] as Vec3, rotationY: Math.PI / 2, width: 2.6, height: 3.4 },
      { position: [lx1 - 0.01, 2.8, z] as Vec3, rotationY: -Math.PI / 2, width: 2.6, height: 3.4 },
    ]),
    // And a pair on the far wall of each room, either side of its name.
    ...sideRooms.flatMap((room) => {
      const centre = (room.x[0] + room.x[1]) / 2;
      return [-4.2, 4.2].map((dx) => ({
        position: [centre + dx, 3, room.z[0] + 0.01] as Vec3,
        rotationY: 0,
        width: 2.2,
        height: 3.6,
      }));
    }),
  ];

  const plants: Plant[] = [
    // Lobby corners, and either side of the kiosk.
    { x: lx0 + 1, z: 1, size: 1.6 },
    { x: lx1 - 1, z: 1, size: 1.6 },
    { x: lx0 + 1, z: lz1 - 1, size: 1.3 },
    { x: lx1 - 1, z: lz1 - 1, size: 1.3 },
    { x: -1.75, z: 1.55, size: 1 },
    { x: 1.75, z: 1.55, size: 1 },
    // The corners of each room.
    ...sideRooms.flatMap((room) => [
      { x: room.x[0] + 1, z: room.z[0] + 1, size: 1.5 },
      { x: room.x[1] - 1, z: room.z[0] + 1, size: 1.5 },
      { x: room.x[0] + 1, z: -1, size: 1.1 },
      { x: room.x[1] - 1, z: -1, size: 1.1 },
    ]),
  ];

  const walkers: Walker[] = [
    // Two people looking round the edges of the lobby, clear of the way to the doors.
    { room: "lobby", from: [lx0 + 2, 4], to: [lx0 + 2, lz1 - 3], color: PEOPLE[0], phase: 0 },
    { room: "lobby", from: [lx1 - 2, lz1 - 3], to: [lx1 - 4, 4.5], color: PEOPLE[1], phase: 5 },
    // One across the far end of each room, behind the exhibits.
    ...sideRooms.map((room, i) => ({
      room: room.id,
      from: [room.x[0] + 2.6, room.z[0] + 1.6] as [number, number],
      to: [room.x[1] - 2.6, room.z[0] + 1.6] as [number, number],
      color: PEOPLE[2 + (i % 2)],
      phase: 3 + i * 4,
    })),
  ];

  return { skylights: rooms.flatMap(skylightsFor), windows, plants, walkers };
}

/** Walking pace, in metres a second, and the pause at each end of a walk, in seconds. */
export const WALK_SPEED = 0.7;
export const WALK_PAUSE = 2.5;

/** Where a walker is at time `t` (seconds), and which way they face. */
export function walkerAt(walker: Walker, t: number): { x: number; z: number; heading: number; moving: boolean } {
  const [ax, az] = walker.from;
  const [bx, bz] = walker.to;
  const length = Math.hypot(bx - ax, bz - az);
  const leg = length / WALK_SPEED;
  const loop = 2 * (leg + WALK_PAUSE);
  const time = (((t + walker.phase) % loop) + loop) % loop;
  const there = Math.atan2(bx - ax, bz - az);
  const back = Math.atan2(ax - bx, az - bz);
  const at = (share: number) => ({ x: ax + (bx - ax) * share, z: az + (bz - az) * share });
  if (time < leg) return { ...at(time / leg), heading: there, moving: true };
  if (time < leg + WALK_PAUSE) return { ...at(1), heading: there, moving: false };
  if (time < 2 * leg + WALK_PAUSE) return { ...at(1 - (time - leg - WALK_PAUSE) / leg), heading: back, moving: true };
  return { ...at(0), heading: back, moving: false };
}

/** Doorways, as x ranges on the z = 0 wall, kept clear of plants. */
export const doorSpan = (room: Room) =>
  room.doorX === undefined ? null : ([room.doorX - DOOR.width / 2, room.doorX + DOOR.width / 2] as const);
