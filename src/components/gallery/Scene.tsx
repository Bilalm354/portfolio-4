"use client";

import { ContactShadows, RoundedBox, useTexture } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { type ReactNode, Suspense, useEffect, useMemo, useRef } from "react";
import {
  CatmullRomCurve3,
  type Curve,
  type Group,
  LineCurve3,
  type Mesh,
  type MeshStandardMaterial,
  type PerspectiveCamera,
  Vector3,
} from "three";
import {
  clampToRoom,
  DOOR,
  type Exhibit,
  type Room,
  travelPath,
  type Vec3,
  WALL_HEIGHT,
} from "@/lib/gallery/exhibits";
import { COLORS, floorTexture, numberWallTexture, signTexture, textTexture } from "./textures";

interface SceneProps {
  rooms: Room[];
  exhibits: Exhibit[];
  index: number;
  onSelect: (index: number) => void;
  reducedMotion: boolean;
}

/** The width of each kind of exhibit that must fit on screen, in metres. */
const VIEW_WIDTH: Record<Exhibit["kind"], number> = { intro: 9, project: 3.7, work: 3.6, ai: 3.4 };

/** Room the info card takes up, so exhibits are framed in the space that is left. */
function cardInset(width: number, height: number) {
  if (width > 640) return { x: Math.min(480, width * 0.45), y: 0 };
  return { x: 0, y: height * 0.38 };
}

type Select = (event: ThreeEvent<MouseEvent>) => void;

export default function Scene({ rooms, exhibits, index, onSelect, reducedMotion }: SceneProps) {
  const lobby = rooms.find((r) => r.id === "lobby")!;
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ fov: 50, near: 0.1, far: 80, position: exhibits[0].camera.position }}
      gl={{ antialias: true }}
      aria-hidden
    >
      <color attach="background" args={[COLORS.wall]} />
      <fog attach="fog" args={[COLORS.wall, 20, 50]} />
      <hemisphereLight args={["#ffffff", "#f1ece3", 1.9]} />
      <directionalLight position={[3, 8, 4]} intensity={0.9} />
      <ambientLight intensity={0.55} />
      {rooms.map((room) => (
        <RoomShell key={room.id} room={room} doors={room.id === "lobby" ? rooms.flatMap((r) => r.doorX ?? []) : []} />
      ))}
      <Suspense fallback={null}>
        <Signs rooms={rooms} lobby={lobby} title={exhibits[0]} />
        {exhibits.map((exhibit, i) => {
          const select: Select = (event) => {
            event.stopPropagation();
            // A drag or swipe is not a click.
            if (event.delta > 8) return;
            onSelect(i);
          };
          const animate = i === index && !reducedMotion;
          switch (exhibit.kind) {
            case "project":
              return <ProjectFrame key={exhibit.id} exhibit={exhibit} onClick={select} />;
            case "work":
              return <WorkExhibit key={exhibit.id} exhibit={exhibit} animate={animate} onClick={select} />;
            case "ai":
              return <Kiosk key={exhibit.id} exhibit={exhibit} onClick={select} />;
            default:
              return null;
          }
        })}
        {rooms.map((room) => (
          <ContactShadows
            key={room.id}
            position={[(room.x[0] + room.x[1]) / 2, 0.004, (room.z[0] + room.z[1]) / 2]}
            scale={[room.x[1] - room.x[0], room.z[1] - room.z[0]]}
            resolution={512}
            far={1.6}
            blur={2.4}
            opacity={0.38}
            color={COLORS.ink}
            frames={1}
          />
        ))}
      </Suspense>
      <CameraRig rooms={rooms} stop={exhibits[index]} reducedMotion={reducedMotion} />
    </Canvas>
  );
}

const pointer = {
  onPointerOver: (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "pointer";
  },
  onPointerOut: () => {
    document.body.style.cursor = "";
  },
};

interface Segment {
  from: number;
  to: number;
  bottom: number;
  top: number;
}

/** Pieces of a wall from `from` to `to`, leaving a doorway at each gap. */
function wallSegments(from: number, to: number, gaps: number[]): Segment[] {
  const half = DOOR.width / 2;
  const segments: Segment[] = [];
  let start = from;
  for (const gap of [...gaps].sort((a, b) => a - b)) {
    if (gap - half <= from || gap + half >= to) continue;
    segments.push({ from: start, to: gap - half, bottom: 0, top: WALL_HEIGHT });
    segments.push({ from: gap - half, to: gap + half, bottom: DOOR.height, top: WALL_HEIGHT });
    start = gap + half;
  }
  segments.push({ from: start, to, bottom: 0, top: WALL_HEIGHT });
  return segments;
}

/**
 * One wall, facing into the room. `normal` is the direction it faces; walls along x face ±z,
 * walls along z face ±x.
 */
function Wall({ axis, at, from, to, gaps = [], facing }: {
  axis: "x" | "z";
  at: number;
  from: number;
  to: number;
  gaps?: number[];
  facing: 1 | -1;
}) {
  const rotationY = axis === "x" ? (facing === 1 ? 0 : Math.PI) : facing === 1 ? Math.PI / 2 : -Math.PI / 2;
  const place = (along: number, y: number, out = 0): Vec3 =>
    axis === "x" ? [along, y, at + facing * out] : [at + facing * out, y, along];
  return (
    <group>
      {wallSegments(from, to, gaps).map((s) => (
        <group key={`${s.from}${s.bottom}`}>
          <mesh position={place((s.from + s.to) / 2, (s.bottom + s.top) / 2)} rotation-y={rotationY}>
            <planeGeometry args={[s.to - s.from, s.top - s.bottom]} />
            <meshStandardMaterial color={COLORS.wall} />
          </mesh>
          {s.bottom === 0 && (
            // Skirting board in the accent colour.
            <mesh position={place((s.from + s.to) / 2, 0.06, 0.02)} rotation-y={rotationY}>
              <boxGeometry args={[s.to - s.from, 0.12, 0.04]} />
              <meshStandardMaterial color={COLORS.accent} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

function RoomShell({ room, doors }: { room: Room; doors: number[] }) {
  const [x0, x1] = room.x;
  const [z0, z1] = room.z;
  const width = x1 - x0;
  const depth = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const floor = useMemo(() => {
    const texture = floorTexture();
    texture.repeat.set(width / 4, depth / 4);
    return texture;
  }, [width, depth]);
  const lights = Array.from({ length: Math.max(1, Math.floor(depth / 5)) }, (_, i) => z1 - 2.5 - i * 5);
  // The back walls of the side rooms and the lobby share the line z = 0, each with its doorway.
  const backGaps = room.id === "lobby" ? doors : room.doorX !== undefined ? [room.doorX] : [];

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[cx, 0, cz]}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial map={floor} roughness={0.85} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[cx, WALL_HEIGHT, cz]}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color={COLORS.ceiling} />
      </mesh>
      <Wall axis="z" at={x0} from={z0} to={z1} facing={1} />
      <Wall axis="z" at={x1} from={z0} to={z1} facing={-1} />
      {room.id === "lobby" ? (
        <>
          <Wall axis="x" at={z0} from={x0} to={x1} gaps={backGaps} facing={1} />
          <Wall axis="x" at={z1} from={x0} to={x1} facing={-1} />
        </>
      ) : (
        <>
          <Wall axis="x" at={z0} from={x0} to={x1} facing={1} />
          <Wall axis="x" at={z1} from={x0} to={x1} gaps={backGaps} facing={-1} />
        </>
      )}
      {room.doorX !== undefined && <DoorFrame x={room.doorX} />}
      {lights.map((z) =>
        [cx - width / 4, cx + width / 4].map((x) => (
          <mesh key={`${x}${z}`} position={[x, WALL_HEIGHT - 0.02, z]}>
            <boxGeometry args={[0.18, 0.03, 2.4]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        )),
      )}
    </group>
  );
}

function DoorFrame({ x }: { x: number }) {
  const half = DOOR.width / 2;
  const material = <meshStandardMaterial color={COLORS.accent} roughness={0.6} />;
  return (
    <group position={[x, 0, 0]}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (half + 0.05), DOOR.height / 2, 0]}>
          <boxGeometry args={[0.1, DOOR.height, 0.3]} />
          {material}
        </mesh>
      ))}
      <mesh position={[0, DOOR.height + 0.05, 0]}>
        <boxGeometry args={[DOOR.width + 0.2, 0.1, 0.3]} />
        {material}
      </mesh>
    </group>
  );
}

/** The owner's name over the kiosk, a sign over each doorway, and each room's name on its far wall. */
function Signs({ rooms, lobby, title }: { rooms: Room[]; lobby: Room; title: Exhibit }) {
  const name = useMemo(
    () =>
      textTexture(
        [
          { text: title.title, size: 120, font: "serif", gapAfter: 24 },
          { text: title.subtitle, size: 44, color: COLORS.accent, label: true },
        ],
        { width: 1600, height: 400, background: "transparent", padding: 70, align: "center" },
      ),
    [title],
  );
  const signs = useMemo(
    () =>
      rooms
        .filter((r) => r.doorX !== undefined)
        .map((room) => ({ room, over: signTexture(room.name), far: signTexture(room.name, "Room") })),
    [rooms],
  );
  const centre = (lobby.x[0] + lobby.x[1]) / 2;
  return (
    <group>
      <mesh position={[centre, 3.3, lobby.z[0] + 0.01]}>
        <planeGeometry args={[3.6, 0.9]} />
        <meshBasicMaterial map={name} transparent toneMapped={false} />
      </mesh>
      {signs.map(({ room, over, far }) => (
        <group key={room.id}>
          <mesh position={[room.doorX!, 3.55, 0.02]}>
            <planeGeometry args={[1.9, 0.6]} />
            <meshBasicMaterial map={over} transparent toneMapped={false} />
          </mesh>
          <mesh position={[(room.x[0] + room.x[1]) / 2, 2.6, room.z[0] + 0.01]}>
            <planeGeometry args={[3.2, 1.0]} />
            <meshBasicMaterial map={far} transparent toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function usePlaque(exhibit: Exhibit, width: number, height: number) {
  return useMemo(
    () =>
      textTexture(
        [
          { text: exhibit.eyebrow, size: 26, color: COLORS.muted, label: true, gapAfter: 14 },
          { text: exhibit.title, size: 58, font: "serif", maxLines: 2, gapAfter: 10 },
          { text: exhibit.subtitle, size: 30, color: COLORS.muted, maxLines: 2 },
        ],
        { width, height },
      ),
    [exhibit, width, height],
  );
}

function ProjectFrame({ exhibit, onClick }: { exhibit: Exhibit; onClick: Select }) {
  const screenshot = useTexture(exhibit.image!, (texture) => {
    texture.anisotropy = 8;
  });
  const plaque = usePlaque(exhibit, 1024, 360);
  return (
    <group position={exhibit.position} rotation-y={exhibit.rotationY} onClick={onClick} {...pointer}>
      <mesh position={[0, 2.05, 0.04]}>
        <boxGeometry args={[3.36, 2.16, 0.08]} />
        <meshStandardMaterial color={COLORS.accent} roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.05, 0.085]}>
        <planeGeometry args={[3.2, 2.0]} />
        <meshBasicMaterial map={screenshot} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.62, 0.02]}>
        <planeGeometry args={[1.7, 0.6]} />
        <meshBasicMaterial map={plaque} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Keeps rendering while an object moves; with frameloop="demand" nothing draws otherwise. */
function useMotion(animate: boolean, step: (time: number) => void) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (!animate) step(0);
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `step` is recreated every render.
  }, [animate, invalidate]);
  useFrame((state) => {
    if (!animate) return;
    step(state.clock.elapsedTime);
    invalidate();
  });
}

/** A blank phone with a softly glowing screen. Nothing from the real app. */
function Phone({ animate }: { animate: boolean }) {
  const group = useRef<Group>(null);
  const screen = useRef<MeshStandardMaterial>(null);
  useMotion(animate, (t) => {
    if (group.current) group.current.rotation.y = -0.35 + Math.sin(t * 0.6) * 0.25;
    if (screen.current) screen.current.emissiveIntensity = 0.35 + (Math.sin(t * 1.6) + 1) * 0.25;
  });
  return (
    <group ref={group} position={[0, 0.5, 0]} rotation-y={-0.35}>
      <RoundedBox args={[0.46, 0.9, 0.06]} radius={0.05}>
        <meshStandardMaterial color={COLORS.accent} roughness={0.4} />
      </RoundedBox>
      <mesh position={[0, 0, 0.031]}>
        <planeGeometry args={[0.38, 0.76]} />
        <meshStandardMaterial ref={screen} color={COLORS.accentSoft} emissive="#ffffff" emissiveIntensity={0.35} />
      </mesh>
    </group>
  );
}

/** Messages flow from one service, along a queue, into another: none pile up or get lost. */
function Queue({ animate }: { animate: boolean }) {
  const dots = useRef<(Mesh | null)[]>([]);
  const count = 7;
  useMotion(animate, (t) => {
    dots.current.forEach((dot, i) => {
      if (dot) dot.position.x = -0.38 + (((t * 0.22 + i / count) % 1) + 1) % 1 * 0.76;
    });
  });
  return (
    <group position={[0, 0.2, 0]}>
      {[-0.6, 0.6].map((x) => (
        <RoundedBox key={x} args={[0.32, 0.38, 0.32]} radius={0.04} position={[x, 0, 0]}>
          <meshStandardMaterial color={COLORS.accent} roughness={0.45} />
        </RoundedBox>
      ))}
      <mesh rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.075, 0.075, 0.9, 24, 1, true]} />
        <meshStandardMaterial color={COLORS.accentSoft} transparent opacity={0.55} />
      </mesh>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} ref={(m) => void (dots.current[i] = m)} position={[-0.38 + (i / count) * 0.76, 0, 0]}>
          <sphereGeometry args={[0.04, 16, 12]} />
          <meshStandardMaterial color={COLORS.accent} />
        </mesh>
      ))}
    </group>
  );
}

/** A low-poly L-shaped run of kitchen units with a wooden worktop, turning slowly. */
function Kitchen({ animate }: { animate: boolean }) {
  const group = useRef<Group>(null);
  useMotion(animate, (t) => {
    if (group.current) group.current.rotation.y = -0.5 + Math.sin(t * 0.4) * 0.35;
  });
  const box = (key: string, position: Vec3, size: Vec3, color: string): ReactNode => (
    <mesh key={key} position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
  );
  // Base units along x, then a return along -z: [x, z] of each.
  const units: [number, number][] = [
    [-0.3, 0],
    [0, 0],
    [0.3, 0],
    [0.3, -0.3],
  ];
  return (
    <group ref={group} rotation-y={-0.5} position={[0, 0, 0.1]}>
      {units.map(([x, z]) => (
        <group key={`${x}${z}`}>
          {box("unit", [x, 0.16, z], [0.29, 0.3, 0.29], COLORS.paper)}
          {/* A navy handle on each door, facing out of the L. */}
          {z === 0
            ? box("handle", [x, 0.26, 0.15], [0.14, 0.02, 0.02], COLORS.accent)
            : box("handle", [x + 0.15, 0.26, z], [0.02, 0.02, 0.14], COLORS.accent)}
        </group>
      ))}
      {box("kick", [0.05, 0.01, 0], [0.88, 0.02, 0.26], COLORS.accent)}
      {box("tall", [-0.6, 0.36, 0], [0.29, 0.72, 0.3], COLORS.accent)}
      {box("top", [0, 0.325, 0], [0.9, 0.03, 0.32], COLORS.floor)}
      {box("topReturn", [0.3, 0.325, -0.32], [0.32, 0.03, 0.34], COLORS.floor)}
    </group>
  );
}

function WorkExhibit({ exhibit, animate, onClick }: { exhibit: Exhibit; animate: boolean; onClick: Select }) {
  const plaque = usePlaque(exhibit, 1024, 520);
  const wall = useMemo(() => numberWallTexture(exhibit.figures ?? [], exhibit.tags), [exhibit]);
  const Symbol = { phone: Phone, queue: Queue, kitchen: Kitchen }[exhibit.symbol ?? "queue"];
  return (
    <group position={exhibit.position} rotation-y={exhibit.rotationY} onClick={onClick} {...pointer}>
      {/* The number wall, painted on the wall behind the plinth. */}
      <mesh position={[0, 2.55, -1.9 + 0.02]}>
        <planeGeometry args={[3.4, 1.7]} />
        <meshBasicMaterial map={wall} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.1, 1.0, 1.1]} />
        <meshStandardMaterial color={COLORS.plinth} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.52, 0.552]}>
        <planeGeometry args={[0.98, 0.5]} />
        <meshBasicMaterial map={plaque} toneMapped={false} />
      </mesh>
      <group position={[0, 1.0, 0]}>
        <Symbol animate={animate} />
      </group>
    </group>
  );
}

function Kiosk({ exhibit, onClick }: { exhibit: Exhibit; onClick: Select }) {
  const screen = useMemo(
    () =>
      textTexture(
        [
          { text: exhibit.eyebrow, size: 30, color: "#c9d6e8", label: true, gapAfter: 26 },
          { text: exhibit.title, size: 84, font: "serif", color: "#ffffff", gapAfter: 22 },
          { text: exhibit.subtitle, size: 36, color: "#dbe4f0", gapAfter: 60 },
          { text: "Tap to ask a question", size: 30, color: "#ffffff", label: true },
        ],
        { width: 1024, height: 600, background: COLORS.accent, padding: 80, align: "center" },
      ),
    [exhibit],
  );
  return (
    <group position={exhibit.position} onClick={onClick} {...pointer}>
      <mesh position={[0, 1.05, -0.1]}>
        <boxGeometry args={[2.0, 2.1, 0.2]} />
        <meshStandardMaterial color={COLORS.plinth} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.45, 0.005]}>
        <planeGeometry args={[1.76, 1.03]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.03, 0.3]}>
        <boxGeometry args={[2.4, 0.06, 1.0]} />
        <meshStandardMaterial color={COLORS.accent} />
      </mesh>
    </group>
  );
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

interface Trip {
  curve: Curve<Vector3>;
  fromLook: Vector3;
  /** Through a doorway: look ahead along the way, then turn to the exhibit. */
  throughDoor: boolean;
  t: number;
  duration: number;
}

/**
 * Walks the camera to the current stop, through doorways when it changes room, and pulls back
 * on narrow screens so the exhibit fits.
 */
function CameraRig({ rooms, stop, reducedMotion }: { rooms: Room[]; stop: Exhibit; reducedMotion: boolean }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const { width, height } = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const look = useRef<Vector3 | null>(null);
  const trip = useRef<Trip | null>(null);
  const inset = cardInset(width, height);
  const aspect = (width - inset.x) / height;

  // Centre the picture in the space beside (or above) the info card.
  useEffect(() => {
    camera.setViewOffset(width, height, -inset.x / 2, inset.y / 2, width, height);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, width, height, inset.x, inset.y, invalidate]);

  const goal = useMemo(() => {
    const target = new Vector3(...stop.camera.target);
    const position = new Vector3(...stop.camera.position);
    const needed = VIEW_WIDTH[stop.kind] / 2 / (Math.tan((camera.fov * Math.PI) / 360) * aspect);
    const offset = position.clone().sub(target);
    if (needed > offset.length()) position.copy(target).add(offset.setLength(needed));
    const room = rooms.find((r) => r.id === stop.room)!;
    position.set(...clampToRoom(room, position.toArray() as Vec3));
    return { position, target };
  }, [stop, aspect, camera.fov, rooms]);

  useEffect(() => {
    if (!look.current || reducedMotion) {
      camera.position.copy(goal.position);
      look.current = goal.target.clone();
      camera.lookAt(look.current);
      trip.current = null;
      invalidate();
      return;
    }
    const points = travelPath(rooms, camera.position.toArray() as Vec3, goal.position.toArray() as Vec3).map(
      (p) => new Vector3(...p),
    );
    const curve =
      points.length > 2 ? new CatmullRomCurve3(points, false, "centripetal") : new LineCurve3(points[0], points[1]);
    const length = curve.getLength();
    trip.current = {
      curve,
      fromLook: look.current.clone(),
      throughDoor: points.length > 2,
      t: 0,
      duration: Math.min(4.5, Math.max(1, 0.8 + length / 3.2)),
    };
    invalidate();
  }, [goal, reducedMotion, camera, invalidate, rooms]);

  useFrame((_, delta) => {
    const current = trip.current;
    if (!current || !look.current) return;
    current.t = Math.min(1, current.t + Math.min(delta, 0.1) / current.duration);
    const e = easeInOut(current.t);
    camera.position.copy(current.curve.getPointAt(e));
    if (current.throughDoor) {
      const ahead = current.curve.getPointAt(Math.min(1, e + 0.12));
      ahead.y = camera.position.y;
      look.current
        .copy(current.fromLook)
        .lerp(ahead, smoothstep(0, 0.2, e))
        .lerp(goal.target, smoothstep(0.6, 1, e));
    } else {
      look.current.lerpVectors(current.fromLook, goal.target, e);
    }
    camera.lookAt(look.current);
    if (current.t < 1) invalidate();
    else trip.current = null;
  });

  return null;
}
