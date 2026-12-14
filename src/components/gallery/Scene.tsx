"use client";

import { ContactShadows, RoundedBox, useTexture } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CatmullRomCurve3,
  type Group,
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
  type RoomId,
  roomAt,
  type Vec3,
  WALL_HEIGHT,
  walkPath,
} from "@/lib/gallery/exhibits";
import { dragLook, isAway, type LookOffset, lookTarget, stepCloser, wrapAngle } from "@/lib/gallery/look";
import { COLORS, floorTexture, numberWallTexture, signTexture, textTexture } from "./textures";

interface SceneProps {
  rooms: Room[];
  exhibits: Exhibit[];
  index: number;
  onSelect: (index: number) => void;
  reducedMotion: boolean;
  /** Jump straight to the stop (the screen is faded out while it happens). */
  instant: boolean;
  /** Stand closer to the current exhibit. */
  closer: boolean;
  /** Counts clicks on an exhibit you are at; each one makes its object put on a little show. */
  poke: { index: number; n: number };
  /** Changes when the visitor asks to face the exhibit again. */
  recentre: number;
  /** A doorway was clicked. */
  onRoom: (room: RoomId) => void;
  /** Whether the visitor has looked away from the exhibit. */
  onLookAway: (away: boolean) => void;
}

/** The width of each kind of exhibit that must fit on screen, in metres. */
const VIEW_WIDTH: Record<Exhibit["kind"], number> = { intro: 9, project: 3.7, work: 3.6, ai: 3.4 };

/** Room the info card takes up, so exhibits are framed in the space that is left. */
function cardInset(width: number, height: number) {
  if (width > 640) return { x: Math.min(480, width * 0.45), y: 0 };
  return { x: 0, y: height * 0.38 };
}

type Select = (event: ThreeEvent<MouseEvent>) => void;

export default function Scene({
  rooms,
  exhibits,
  index,
  onSelect,
  reducedMotion,
  instant,
  closer,
  poke,
  recentre,
  onRoom,
  onLookAway,
}: SceneProps) {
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
              return (
                <WorkExhibit
                  key={exhibit.id}
                  exhibit={exhibit}
                  animate={animate}
                  poke={poke.index === i && !reducedMotion ? poke.n : 0}
                  onClick={select}
                />
              );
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
      <Doorways rooms={rooms} onRoom={onRoom} />
      <CameraRig
        rooms={rooms}
        stop={exhibits[index]}
        reducedMotion={reducedMotion}
        instant={instant}
        closer={closer}
        recentre={recentre}
        onLookAway={onLookAway}
      />
    </Canvas>
  );
}

const setCursor = (event: ThreeEvent<PointerEvent>, cursor: string) => {
  if (event.nativeEvent.target instanceof HTMLElement) event.nativeEvent.target.style.cursor = cursor;
};

/** A pointer cursor over something clickable, and whether it is hovered (to light it up). */
function useHover() {
  const [hovered, setHovered] = useState(false);
  const handlers = {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      setHovered(true);
      setCursor(event, "pointer");
    },
    onPointerOut: (event: ThreeEvent<PointerEvent>) => {
      setHovered(false);
      setCursor(event, "");
    },
  };
  return [hovered, handlers] as const;
}

/** A hovered frame or base turns a lighter navy. */
const HOVER_ACCENT = "#34539a";

/** Click a doorway to go into that room, or back to the lobby from inside it. */
function Doorways({ rooms, onRoom }: { rooms: Room[]; onRoom: (room: RoomId) => void }) {
  const [, hover] = useHover();
  return (
    <group>
      {rooms
        .filter((room) => room.doorX !== undefined)
        .map((room) => (
          <mesh
            key={room.id}
            position={[room.doorX!, DOOR.height / 2, 0]}
            onClick={(event) => {
              event.stopPropagation();
              if (event.delta <= 8) onRoom(room.id);
            }}
            {...hover}
          >
            <planeGeometry args={[DOOR.width, DOOR.height]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} side={2} />
          </mesh>
        ))}
    </group>
  );
}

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
  const [hovered, hover] = useHover();
  return (
    <group position={exhibit.position} rotation-y={exhibit.rotationY} onClick={onClick} {...hover}>
      <mesh position={[0, 2.05, 0.04]}>
        <boxGeometry args={[3.36, 2.16, 0.08]} />
        <meshStandardMaterial color={hovered ? HOVER_ACCENT : COLORS.accent} roughness={0.6} />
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

/** Gentle at both ends, with no sudden pull. */
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

const POKE_SECONDS = 1.6;

/**
 * Keeps rendering while an object moves; with frameloop="demand" nothing draws otherwise.
 * `step` gets the time and how far through a click's little show it is (0 to 1, eased; 0 when none).
 */
function useMotion(animate: boolean, poke: number, step: (time: number, burst: number) => void) {
  const invalidate = useThree((state) => state.invalidate);
  const started = useRef<number | null>(null);
  useEffect(() => {
    if (!animate) step(0, 0);
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `step` is recreated every render.
  }, [animate, invalidate]);
  useEffect(() => {
    if (poke > 0) started.current = performance.now();
    invalidate();
  }, [poke, invalidate]);
  useFrame((state) => {
    let burst: number | null = null;
    if (started.current !== null) {
      burst = Math.min(1, (performance.now() - started.current) / 1000 / POKE_SECONDS);
      if (burst >= 1) started.current = null;
    }
    if (!animate && burst === null) return;
    step(animate ? state.clock.elapsedTime : 0, burst === null ? 0 : easeInOutSine(burst));
    if (animate || started.current !== null) invalidate();
  });
}

const TURN = Math.PI * 2;

/** A blank phone with a softly glowing screen. Nothing from the real app. */
function Phone({ animate, poke }: SymbolProps) {
  const group = useRef<Group>(null);
  const screen = useRef<MeshStandardMaterial>(null);
  // Clicked: it turns once, and the screen lights up.
  useMotion(animate, poke, (t, burst) => {
    if (group.current) group.current.rotation.y = -0.35 + Math.sin(t * 0.6) * 0.25 + burst * TURN;
    if (screen.current) {
      screen.current.emissiveIntensity = 0.35 + (Math.sin(t * 1.6) + 1) * 0.25 + Math.sin(burst * Math.PI) * 0.9;
    }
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
function Queue({ animate, poke }: SymbolProps) {
  const dots = useRef<(Mesh | null)[]>([]);
  const count = 7;
  // Clicked: a rush of messages, every one still delivered.
  useMotion(animate, poke, (t, burst) => {
    dots.current.forEach((dot, i) => {
      if (dot) dot.position.x = -0.38 + ((((t * 0.22 + i / count + burst * 2) % 1) + 1) % 1) * 0.76;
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
function Kitchen({ animate, poke }: SymbolProps) {
  const group = useRef<Group>(null);
  // Clicked: it turns round once, to show every side.
  useMotion(animate, poke, (t, burst) => {
    if (group.current) group.current.rotation.y = -0.5 + Math.sin(t * 0.4) * 0.35 + burst * TURN;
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

function WorkExhibit({
  exhibit,
  animate,
  poke,
  onClick,
}: { exhibit: Exhibit; animate: boolean; poke: number; onClick: Select }) {
  const plaque = usePlaque(exhibit, 1024, 520);
  const wall = useMemo(() => numberWallTexture(exhibit.figures ?? [], exhibit.tags), [exhibit]);
  const Symbol = { phone: Phone, queue: Queue, kitchen: Kitchen }[exhibit.symbol ?? "queue"];
  const [hovered, hover] = useHover();
  return (
    <group position={exhibit.position} rotation-y={exhibit.rotationY} onClick={onClick} {...hover}>
      {/* The number wall, painted on the wall behind the plinth. */}
      <mesh position={[0, 2.55, -1.9 + 0.02]}>
        <planeGeometry args={[3.4, 1.7]} />
        <meshBasicMaterial map={wall} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.1, 1.0, 1.1]} />
        <meshStandardMaterial color={COLORS.plinth} roughness={0.9} emissive={COLORS.accent} emissiveIntensity={hovered ? 0.08 : 0} />
      </mesh>
      <mesh position={[0, 0.52, 0.552]}>
        <planeGeometry args={[0.98, 0.5]} />
        <meshBasicMaterial map={plaque} toneMapped={false} />
      </mesh>
      <group position={[0, 1.0, 0]}>
        <Symbol animate={animate} poke={poke} />
      </group>
    </group>
  );
}

interface SymbolProps {
  animate: boolean;
  poke: number;
}

function Kiosk({ exhibit, onClick }: { exhibit: Exhibit; onClick: Select }) {
  const [hovered, hover] = useHover();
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
    <group position={exhibit.position} onClick={onClick} {...hover}>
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
        <meshStandardMaterial color={hovered ? HOVER_ACCENT : COLORS.accent} />
      </mesh>
    </group>
  );
}

interface Heading {
  yaw: number;
  pitch: number;
}

/** A walk from one stop to the next, along a smooth curve through any doorways on the way. */
interface Walk {
  curve: CatmullRomCurve3;
  length: number;
  /** Through a doorway: look where you are going on the way. */
  bends: boolean;
  from: Heading;
  to: Heading;
  /** The last direction of travel, kept for the very end of the walk where it gets unreliable. */
  ahead: Heading;
  t: number;
  duration: number;
}

/** On a walk through a doorway, the camera looks at the path this far ahead, in metres. */
const LOOK_AHEAD = 4;

const headingTo = (from: Vector3, to: Vector3): Heading => {
  const d = to.clone().sub(from);
  return { yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / (d.length() || 1)) };
};

/** Turns from one heading towards another the short way round. */
const mixHeading = (a: Heading, b: Heading, w: number): Heading => ({
  yaw: a.yaw + wrapAngle(b.yaw - a.yaw) * w,
  pitch: a.pitch + (b.pitch - a.pitch) * w,
});

const smoothstep = (from: number, to: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Turning back to face the exhibit, eased over `duration` seconds. */
interface Settle {
  from: LookOffset;
  t: number;
  duration: number;
}

/**
 * Moves the camera to the current stop: a smooth walk along a wall, across the room or through
 * the doorways, or an instant jump while the gallery is faded out. Pulls back on narrow screens so the exhibit fits.
 * Dragging turns the view from where the camera stands, to look around the room; moving to
 * another stop turns it back to face the exhibit.
 */
function CameraRig({
  rooms,
  stop,
  reducedMotion,
  instant,
  closer,
  recentre,
  onLookAway,
}: {
  rooms: Room[];
  stop: Exhibit;
  reducedMotion: boolean;
  instant: boolean;
  closer: boolean;
  recentre: number;
  onLookAway: (away: boolean) => void;
}) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const gl = useThree((state) => state.gl);
  const { width, height } = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const look = useRef<Vector3 | null>(null);
  const glide = useRef<Walk | null>(null);
  const offset = useRef<LookOffset>({ yaw: 0, pitch: 0 });
  const settle = useRef<Settle | null>(null);
  const away = useRef(false);
  const inset = cardInset(width, height);
  const aspect = (width - inset.x) / height;

  /** Points the camera at the exhibit, turned by however far the visitor has looked round. */
  const aim = useCallback(() => {
    if (!look.current) return;
    const from = camera.position.toArray() as Vec3;
    camera.lookAt(...lookTarget(from, look.current.toArray() as Vec3, offset.current));
    const now = isAway(offset.current);
    if (now !== away.current) {
      away.current = now;
      onLookAway(now);
    }
  }, [camera, onLookAway]);

  const faceExhibit = useCallback(
    (duration: number) => {
      if (duration <= 0) {
        settle.current = null;
        offset.current = { yaw: 0, pitch: 0 };
      } else {
        settle.current = { from: { ...offset.current }, t: 0, duration };
      }
    },
    [],
  );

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
    const offsetFromTarget = position.clone().sub(target);
    if (needed > offsetFromTarget.length()) position.copy(target).add(offsetFromTarget.setLength(needed));
    if (closer) position.set(...stepCloser(position.toArray() as Vec3, stop.camera.target));
    const room = rooms.find((r) => r.id === stop.room)!;
    position.set(...clampToRoom(room, position.toArray() as Vec3));
    return { position, target };
  }, [stop, aspect, camera.fov, rooms, closer]);

  useEffect(() => {
    if (!look.current || reducedMotion || instant) {
      camera.position.copy(goal.position);
      look.current = goal.target.clone();
      glide.current = null;
      faceExhibit(0);
      aim();
      invalidate();
      return;
    }
    const start = camera.position.toArray() as Vec3;
    const points = walkPath(rooms, roomAt(rooms, start).id, stop.room, start, goal.position.toArray() as Vec3);
    const curve = new CatmullRomCurve3(
      points.map((p) => new Vector3(...p)),
      false,
      "centripetal",
    );
    const length = curve.getLength();
    const from = headingTo(camera.position, look.current);
    const to = headingTo(goal.position, goal.target);
    const bends = points.length > 2;
    const turn = Math.abs(wrapAngle(to.yaw - from.yaw));
    // Calm but not slow: longer for longer walks and bigger turns, and never more than about three seconds.
    const duration = bends
      ? Math.min(3.2, Math.max(1.2, 0.8 + length * 0.085))
      : Math.min(2, Math.max(0.6, 0.5 + length * 0.09, 0.6 + turn * 0.35));
    glide.current = { curve, length, bends, from, to, ahead: from, t: 0, duration };
    faceExhibit(glide.current.duration);
    invalidate();
  }, [goal, reducedMotion, instant, camera, invalidate, aim, faceExhibit, rooms, stop.room]);

  // "Face the exhibit" from the overlay.
  const lastRecentre = useRef(recentre);
  useEffect(() => {
    if (recentre === lastRecentre.current) return;
    lastRecentre.current = recentre;
    faceExhibit(reducedMotion ? 0 : 0.6);
    aim();
    invalidate();
  }, [recentre, reducedMotion, faceExhibit, aim, invalidate]);

  // Drag to look around. A short drag still counts as a click on an exhibit (see `select`).
  useEffect(() => {
    const element = gl.domElement;
    let drag: { id: number; x: number; y: number } | null = null;
    const down = (event: PointerEvent) => {
      if (drag || (event.pointerType === "mouse" && event.button !== 0)) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const move = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!dx && !dy) return;
      drag.x = event.clientX;
      drag.y = event.clientY;
      settle.current = null;
      offset.current = dragLook(offset.current, dx, dy, camera.fov, element.clientHeight);
      element.style.cursor = "grabbing";
      aim();
      invalidate();
    };
    const up = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      drag = null;
      element.style.cursor = "";
    };
    element.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      element.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl, camera, aim, invalidate]);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    const current = glide.current;
    const turning = settle.current;
    if ((!current && !turning) || !look.current) return;
    if (current) {
      current.t = Math.min(1, current.t + step / current.duration);
      const u = easeInOutSine(current.t);
      current.curve.getPointAt(u, camera.position);
      let heading: Heading;
      if (current.bends) {
        // Turn from the exhibit to the way ahead, walk, then turn to the next exhibit.
        const ahead = current.curve.getPointAt(Math.min(1, u + LOOK_AHEAD / current.length));
        ahead.y = camera.position.y;
        if (ahead.distanceTo(camera.position) > 0.5) current.ahead = headingTo(camera.position, ahead);
        heading = mixHeading(mixHeading(current.from, current.ahead, smoothstep(0, 0.3, u)), current.to, smoothstep(0.6, 1, u));
      } else {
        heading = mixHeading(current.from, current.to, u);
      }
      look.current.set(
        camera.position.x + Math.sin(heading.yaw) * Math.cos(heading.pitch) * 4,
        camera.position.y + Math.sin(heading.pitch) * 4,
        camera.position.z + Math.cos(heading.yaw) * Math.cos(heading.pitch) * 4,
      );
      if (current.t >= 1) {
        camera.position.copy(goal.position);
        look.current.copy(goal.target);
        glide.current = null;
      }
    }
    if (turning) {
      turning.t = Math.min(1, turning.t + step / turning.duration);
      const k = 1 - easeInOutSine(turning.t);
      offset.current = { yaw: turning.from.yaw * k, pitch: turning.from.pitch * k };
      if (turning.t >= 1) settle.current = null;
    }
    aim();
    if (glide.current || settle.current) invalidate();
  });

  return null;
}
