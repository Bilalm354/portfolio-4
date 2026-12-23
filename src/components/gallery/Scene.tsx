"use client";

import { ContactShadows, RoundedBox, useTexture } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { createContext, type ReactNode, Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import {
  type CanvasTexture,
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
  FRAME_Y,
  type Room,
  type RoomId,
  type Vec3,
  WALL_HEIGHT,
} from "@/lib/gallery/exhibits";
import { stepCloser, wrapAngle } from "@/lib/gallery/look";
import { Decor, Skylights } from "./Decor";
import {
  ANISOTROPY,
  COLORS,
  floorTexture,
  numberWallTexture,
  signTexture,
  skyTexture,
  textTexture,
  wallWashTexture,
} from "./textures";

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
  /** A doorway was clicked. */
  onRoom: (room: RoomId) => void;
  /** What a click on the thing under the pointer would do, or null over nothing clickable. */
  onHover: (label: string | null) => void;
  /** Screen space the overlay covers at the top and bottom, in CSS pixels; exhibits are framed in the rest. */
  inset: { top: number; bottom: number };
}

/**
 * The area around each kind of exhibit that should fill the free part of the screen, in metres.
 * Projects and work exhibits are framed to exactly this; the lobby views only ever pull back.
 */
const VIEW: Record<Exhibit["kind"], { width: number; height: number; exact: boolean }> = {
  intro: { width: 9, height: 4.6, exact: false },
  project: { width: 5.6, height: 3.6, exact: true },
  work: { width: 5.2, height: 4.5, exact: true },
  ai: { width: 3.4, height: 3, exact: false },
};

const HoverLabel = createContext<(label: string | null) => void>(() => {});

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
  onRoom,
  onHover,
  inset,
}: SceneProps) {
  const lobby = rooms.find((r) => r.id === "lobby")!;
  const activeRoom = exhibits[index].room;
  const skylight = useMemo(() => skyTexture("skylight"), []);
  const wallWash = useMemo(() => wallWashTexture(), []);
  useEffect(() => () => skylight.dispose(), [skylight]);
  useEffect(() => () => wallWash.dispose(), [wallWash]);

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2.5]}
      camera={{ fov: 50, near: 0.1, far: 80, position: exhibits[index].camera.position }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <HoverLabel value={onHover}>
        <color attach="background" args={[COLORS.wall]} />
        <fog attach="fog" args={[COLORS.wall, 20, 50]} />
        <hemisphereLight args={["#ffffff", "#f1ece3", 1.9]} />
        <directionalLight position={[3, 8, 4]} intensity={0.9} />
        <ambientLight intensity={0.55} />
        {rooms.map((room) => (
          <RoomShell
            key={room.id}
            room={room}
            skylight={skylight}
            doors={room.id === "lobby" ? rooms.flatMap((r) => r.doorX ?? []) : []}
          />
        ))}
        <TrackLighting rooms={rooms} exhibits={exhibits} />
        <Signs rooms={rooms} lobby={lobby} title={exhibits[0]} />
        {exhibits.map((exhibit, i) => {
          const active = exhibit.room === activeRoom;
          const select: Select = (event) => {
            event.stopPropagation();
            // A drag or swipe is not a click.
            if (event.delta > 8) return;
            onSelect(i);
          };
          const animate = i === index && !reducedMotion;
          const label =
            i !== index
              ? exhibit.title
              : exhibit.kind === "ai"
                ? "Ask a question"
                : closer
                  ? "Step back"
                  : exhibit.kind === "work"
                    ? "Step closer and set it moving"
                    : "Step closer";
          switch (exhibit.kind) {
            case "project":
              return (
                <Suspense key={exhibit.id} fallback={<ProjectFramePlaceholder exhibit={exhibit} wallWash={wallWash} />}>
                  <ProjectFrame exhibit={exhibit} wallWash={wallWash} active={active} label={label} onClick={select} />
                </Suspense>
              );
            case "work":
              return (
                <WorkExhibit
                  key={exhibit.id}
                  exhibit={exhibit}
                  wallWash={wallWash}
                  active={active}
                  animate={animate}
                  poke={poke.index === i && !reducedMotion ? poke.n : 0}
                  label={label}
                  onClick={select}
                />
              );
            case "ai":
              return <Kiosk key={exhibit.id} exhibit={exhibit} active={active} label={label} onClick={select} />;
            default:
              return null;
          }
        })}
        {rooms.map((room) => (
          <ContactShadows
            key={room.id}
            position={[(room.x[0] + room.x[1]) / 2, 0.004, (room.z[0] + room.z[1]) / 2]}
            scale={[room.x[1] - room.x[0], room.z[1] - room.z[0]]}
            resolution={1024}
            far={1.6}
            blur={2.4}
            opacity={0.38}
            color={COLORS.ink}
            frames={1}
          />
        ))}
        <Doorways rooms={rooms} here={activeRoom} onRoom={onRoom} />
        <Suspense fallback={null}>
          <Decor rooms={rooms} activeRoom={activeRoom} animate={!reducedMotion} />
        </Suspense>
        <CameraRig
          rooms={rooms}
          stop={exhibits[index]}
          reducedMotion={reducedMotion}
          instant={instant}
          closer={closer}
          inset={inset}
        />
      </HoverLabel>
    </Canvas>
  );
}

const setCursor = (event: ThreeEvent<PointerEvent>, cursor: string) => {
  if (event.nativeEvent.target instanceof HTMLElement) event.nativeEvent.target.style.cursor = cursor;
};

/** A pointer cursor and a label (what a click does) over something clickable, and whether it is hovered. */
function useHover(label: string, active = true) {
  const [hovered, setHovered] = useState(false);
  const setLabel = use(HoverLabel);
  const isHovered = active && hovered;

  const handlers = active
    ? {
        onPointerOver: (event: ThreeEvent<PointerEvent>) => {
          event.stopPropagation();
          setHovered(true);
          setLabel(label);
          setCursor(event, "pointer");
        },
        onPointerOut: (event: ThreeEvent<PointerEvent>) => {
          setHovered(false);
          setLabel(null);
          setCursor(event, "");
        },
      }
    : {};

  // Keep the label current when what a click does changes under a resting pointer.
  useEffect(() => {
    if (isHovered) setLabel(label);
  }, [isHovered, label, setLabel]);
  useEffect(() => {
    if (!active) setLabel(null);
  }, [active, setLabel]);
  useEffect(() => () => setLabel(null), [setLabel]);

  return [isHovered, handlers] as const;
}

/** A hovered frame or base turns a lighter navy. */
const HOVER_ACCENT = "#34539a";

/** Click a doorway to go into that room, or back to the lobby from inside it. */
function Doorways({ rooms, here, onRoom }: { rooms: Room[]; here: RoomId; onRoom: (room: RoomId) => void }) {
  return (
    <group>
      {rooms
        .filter((room) => room.doorX !== undefined)
        .map((room) => (
          <Doorway
            key={room.id}
            room={room}
            active={here === "lobby" || here === room.id}
            label={here === room.id ? "Back to the lobby" : `Go into ${room.name}`}
            onRoom={onRoom}
          />
        ))}
    </group>
  );
}

function Doorway({
  room,
  active,
  label,
  onRoom,
}: {
  room: Room;
  active: boolean;
  label: string;
  onRoom: (room: RoomId) => void;
}) {
  const [, hover] = useHover(label, active);
  return (
    <mesh
      position={[room.doorX!, DOOR.height / 2, 0]}
      onClick={
        active
          ? (event) => {
              event.stopPropagation();
              if (event.delta <= 8) onRoom(room.id);
            }
          : undefined
      }
      {...hover}
    >
      <planeGeometry args={[DOOR.width, DOOR.height]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} side={2} />
    </mesh>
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
 * One wall, facing into the room. Stops pointer events so rays cannot hit exhibits behind shared walls.
 */
function Wall({
  axis,
  at,
  from,
  to,
  gaps = [],
  facing,
}: {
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
          <mesh
            position={place((s.from + s.to) / 2, (s.bottom + s.top) / 2)}
            rotation-y={rotationY}
            onPointerOver={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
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

function RoomShell({ room, skylight, doors }: { room: Room; skylight: CanvasTexture; doors: number[] }) {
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
  useEffect(() => () => floor.dispose(), [floor]);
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
      <Skylights room={room} sky={skylight} />
    </group>
  );
}

/** Slim matte-navy ceiling track rails and angled heads aimed at each project frame and work wall. */
function TrackLighting({ rooms, exhibits }: { rooms: Room[]; exhibits: Exhibit[] }) {
  const railY = WALL_HEIGHT - 0.16;
  const sideRooms = rooms.filter((r) => r.id !== "lobby");

  return (
    <group>
      {sideRooms.map((room) => {
        const depth = room.z[1] - room.z[0];
        const railLength = Math.max(2, depth - 3.6);
        const railCz = (room.z[0] + room.z[1]) / 2;
        const inset = room.id === "work" ? 1.8 : 1.55;
        const railXs = [room.x[0] + inset, room.x[1] - inset];
        return railXs.map((rx) => (
          <group key={`${room.id}-${rx}`}>
            <mesh position={[rx, railY, railCz]}>
              <boxGeometry args={[0.06, 0.04, railLength]} />
              <meshStandardMaterial color={COLORS.accent} roughness={0.65} />
            </mesh>
            {[railCz - railLength * 0.42, railCz, railCz + railLength * 0.42].map((sz) => (
              <mesh key={sz} position={[rx, railY + 0.09, sz]}>
                <cylinderGeometry args={[0.015, 0.015, 0.16, 12]} />
                <meshStandardMaterial color={COLORS.accent} roughness={0.65} />
              </mesh>
            ))}
          </group>
        ));
      })}
      {exhibits
        .filter((exhibit) => exhibit.kind === "project" || exhibit.kind === "work")
        .map((exhibit) => {
          const room = rooms.find((r) => r.id === exhibit.room)!;
          const facesRight = Math.sin(exhibit.rotationY) > 0;
          const wallX = facesRight ? room.x[0] : room.x[1];
          const facing = facesRight ? 1 : -1;
          const railX = wallX + facing * (exhibit.kind === "work" ? 1.8 : 1.55);
          const z = exhibit.position[2];
          // Aim slightly inward toward the exhibit wall.
          const tiltZ = facing * -0.45;
          return (
            <group key={exhibit.id} position={[railX, railY - 0.08, z]}>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.018, 0.018, 0.08, 12]} />
                <meshStandardMaterial color={COLORS.accent} roughness={0.6} />
              </mesh>
              <group rotation={[0, 0, tiltZ]}>
                <mesh>
                  <cylinderGeometry args={[0.065, 0.082, 0.22, 18]} />
                  <meshStandardMaterial color={COLORS.accent} roughness={0.55} />
                </mesh>
                <mesh position={[0, -0.112, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.064, 18]} />
                  <meshBasicMaterial color="#fff8e8" toneMapped={false} />
                </mesh>
              </group>
            </group>
          );
        })}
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
          { text: title.title, size: 150, font: "serif", gapAfter: 30 },
          { text: title.subtitle, size: 54, color: COLORS.accent, label: true },
        ],
        { width: 2048, height: 512, background: "transparent", padding: 86, align: "center" },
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
  useEffect(() => () => name.dispose(), [name]);
  useEffect(
    () => () => {
      for (const s of signs) {
        s.over.dispose();
        s.far.dispose();
      }
    },
    [signs],
  );
  const centre = (lobby.x[0] + lobby.x[1]) / 2;
  return (
    <group>
      <mesh position={[centre, 3.2, lobby.z[0] + 0.01]}>
        <planeGeometry args={[4.8, 1.2]} />
        <meshBasicMaterial map={name} transparent toneMapped={false} />
      </mesh>
      {signs.map(({ room, over, far }) => (
        <group key={room.id}>
          <mesh position={[room.doorX!, DOOR.height + 0.65, 0.02]}>
            <planeGeometry args={[1.9, 0.6]} />
            <meshBasicMaterial map={over} transparent toneMapped={false} />
          </mesh>
          <mesh position={[(room.x[0] + room.x[1]) / 2, 3.4, room.z[0] + 0.01]}>
            <planeGeometry args={[4, 1.25]} />
            <meshBasicMaterial map={far} transparent toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Framed placeholder shown while a single project's WebP screenshot downloads. */
function ProjectFramePlaceholder({ exhibit, wallWash }: { exhibit: Exhibit; wallWash: CanvasTexture }) {
  return (
    <group position={exhibit.position} rotation-y={exhibit.rotationY}>
      <mesh position={[0, FRAME_Y, 0.005]}>
        <planeGeometry args={[5.6, 3.8]} />
        <meshBasicMaterial map={wallWash} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, FRAME_Y, 0.04]}>
        <boxGeometry args={[4.36, 2.86, 0.08]} />
        <meshStandardMaterial color={COLORS.accent} roughness={0.6} />
      </mesh>
      <mesh position={[0, FRAME_Y, 0.082]}>
        <boxGeometry args={[4.18, 2.68, 0.015]} />
        <meshStandardMaterial color="#faf9f6" roughness={0.9} />
      </mesh>
      <mesh position={[0, FRAME_Y, 0.095]}>
        <planeGeometry args={[3.86, 2.4125]} />
        <meshStandardMaterial color={COLORS.accentSoft} roughness={0.95} />
      </mesh>
    </group>
  );
}

/** A large framed screenshot with a crisp warm-white museum mat and wall wash. */
function ProjectFrame({
  exhibit,
  wallWash,
  active,
  label,
  onClick,
}: {
  exhibit: Exhibit;
  wallWash: CanvasTexture;
  active: boolean;
  label: string;
  onClick: Select;
}) {
  const screenshot = useTexture(exhibit.image!, (texture) => {
    texture.anisotropy = ANISOTROPY;
  });
  const [hovered, hover] = useHover(label, active);
  return (
    <group
      position={exhibit.position}
      rotation-y={exhibit.rotationY}
      onClick={active ? onClick : undefined}
      {...hover}
    >
      <mesh position={[0, FRAME_Y, 0.005]}>
        <planeGeometry args={[5.6, 3.8]} />
        <meshBasicMaterial map={wallWash} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, FRAME_Y, 0.04]}>
        <boxGeometry args={[4.36, 2.86, 0.08]} />
        <meshStandardMaterial color={hovered ? HOVER_ACCENT : COLORS.accent} roughness={0.6} />
      </mesh>
      <mesh position={[0, FRAME_Y, 0.082]}>
        <boxGeometry args={[4.18, 2.68, 0.015]} />
        <meshStandardMaterial color="#faf9f6" roughness={0.9} />
      </mesh>
      <mesh position={[0, FRAME_Y, 0.088]}>
        <boxGeometry args={[3.9, 2.44, 0.01]} />
        <meshStandardMaterial color="#e3e6ee" roughness={0.92} />
      </mesh>
      <mesh position={[0, FRAME_Y, 0.095]}>
        <planeGeometry args={[3.86, 2.4125]} />
        <meshBasicMaterial map={screenshot} toneMapped={false} />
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

const PHONE_BARS: { y: number; h: number; w: number; x: number; accent?: boolean }[] = [
  { y: 0.25, h: 0.055, w: 0.24, x: -0.04, accent: true },
  { y: 0.13, h: 0.12, w: 0.3, x: 0 },
  { y: -0.015, h: 0.08, w: 0.3, x: 0 },
  { y: -0.12, h: 0.08, w: 0.3, x: 0 },
  { y: -0.245, h: 0.065, w: 0.22, x: 0, accent: true },
];

/** A generic blank phone with abstract animated glowing bars. Nothing from the real app. */
function Phone({ animate, poke }: SymbolProps) {
  const group = useRef<Group>(null);
  const screen = useRef<MeshStandardMaterial>(null);
  const bars = useRef<(MeshStandardMaterial | null)[]>([]);
  // Clicked: it turns once, and the abstract bars ripple brightly.
  useMotion(animate, poke, (t, burst) => {
    if (group.current) group.current.rotation.y = -0.35 + Math.sin(t * 0.6) * 0.25 + burst * TURN;
    if (screen.current) {
      screen.current.emissiveIntensity = 0.22 + (Math.sin(t * 1.4) + 1) * 0.14 + Math.sin(burst * Math.PI) * 0.45;
    }
    bars.current.forEach((mat, i) => {
      if (!mat) return;
      const wave = (Math.sin(t * 2.2 - i * 0.75) + 1) * 0.25;
      const ripple = Math.max(0, Math.sin(burst * Math.PI * 1.6 - i * 0.45)) * 0.85;
      mat.emissiveIntensity = 0.35 + wave + ripple;
    });
  });
  return (
    <group ref={group} position={[0, 0.5, 0]} rotation-y={-0.35}>
      <RoundedBox args={[0.46, 0.9, 0.06]} radius={0.05} smoothness={8}>
        <meshStandardMaterial color={COLORS.accent} roughness={0.4} />
      </RoundedBox>
      <mesh position={[0, 0, 0.031]}>
        <planeGeometry args={[0.38, 0.76]} />
        <meshStandardMaterial ref={screen} color={COLORS.accentSoft} emissive="#ffffff" emissiveIntensity={0.22} />
      </mesh>
      {PHONE_BARS.map((bar, i) => (
        <mesh key={bar.y} position={[bar.x, bar.y, 0.034]}>
          <planeGeometry args={[bar.w, bar.h]} />
          <meshStandardMaterial
            ref={(m) => {
              bars.current[i] = m;
            }}
            color={bar.accent ? COLORS.accent : "#ffffff"}
            emissive={bar.accent ? "#5a7fd1" : "#dce6fb"}
            emissiveIntensity={0.4}
            roughness={0.5}
          />
        </mesh>
      ))}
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
    <group position={[0, 0.2, 0]} scale={0.85}>
      {[-0.6, 0.6].map((x) => (
        <RoundedBox key={x} args={[0.32, 0.38, 0.32]} radius={0.04} smoothness={8} position={[x, 0, 0]}>
          <meshStandardMaterial color={COLORS.accent} roughness={0.45} />
        </RoundedBox>
      ))}
      <mesh rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.075, 0.075, 0.9, 48, 1, true]} />
        <meshStandardMaterial color={COLORS.accentSoft} transparent opacity={0.55} />
      </mesh>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} ref={(m) => void (dots.current[i] = m)} position={[-0.38 + (i / count) * 0.76, 0, 0]}>
          <sphereGeometry args={[0.04, 24, 16]} />
          <meshStandardMaterial color={COLORS.accent} />
        </mesh>
      ))}
    </group>
  );
}

/** A low-poly L-shaped run of kitchen units with a wooden worktop, centred and turning slowly. */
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
    <group ref={group} rotation-y={-0.5} position={[0, 0, 0]} scale={0.82}>
      <group position={[0.14, 0, 0.165]}>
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
    </group>
  );
}

function WorkExhibit({
  exhibit,
  wallWash,
  active,
  animate,
  poke,
  label,
  onClick,
}: {
  exhibit: Exhibit;
  wallWash: CanvasTexture;
  active: boolean;
  animate: boolean;
  poke: number;
  label: string;
  onClick: Select;
}) {
  const wall = useMemo(() => numberWallTexture(exhibit.figures ?? [], exhibit.tags), [exhibit]);
  useEffect(() => () => wall.dispose(), [wall]);
  const Symbol = { phone: Phone, queue: Queue, kitchen: Kitchen }[exhibit.symbol ?? "queue"];
  const [hovered, hover] = useHover(label, active);
  return (
    <group
      position={exhibit.position}
      rotation-y={exhibit.rotationY}
      onClick={active ? onClick : undefined}
      {...hover}
    >
      {/* Subtle wall wash behind the number wall. */}
      <mesh position={[0, 2.55, -1.9 + 0.008]}>
        <planeGeometry args={[5.8, 3.6]} />
        <meshBasicMaterial map={wallWash} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {/* The number wall, painted on the wall behind the plinth. */}
      <mesh position={[0, 2.65, -1.9 + 0.02]}>
        <planeGeometry args={[4.2, 2.1]} />
        <meshBasicMaterial map={wall} transparent toneMapped={false} />
      </mesh>
      {/* Tiered museum plinth: stepped navy kick, white column, thin navy inlay, white top cap (top at y = 1.0). */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[1.49, 0.08, 1.29]} />
        <meshStandardMaterial color={COLORS.accent} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.41, 0.84, 1.21]} />
        <meshStandardMaterial
          color={COLORS.plinth}
          roughness={0.9}
          emissive={COLORS.accent}
          emissiveIntensity={hovered ? 0.08 : 0}
        />
      </mesh>
      <mesh position={[0, 0.932, 0]}>
        <boxGeometry args={[1.43, 0.025, 1.23]} />
        <meshStandardMaterial color={hovered ? HOVER_ACCENT : COLORS.accent} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.9725, 0]}>
        <boxGeometry args={[1.45, 0.055, 1.25]} />
        <meshStandardMaterial
          color={COLORS.plinth}
          roughness={0.88}
          emissive={COLORS.accent}
          emissiveIntensity={hovered ? 0.05 : 0}
        />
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

function Kiosk({
  exhibit,
  active,
  label,
  onClick,
}: {
  exhibit: Exhibit;
  active: boolean;
  label: string;
  onClick: Select;
}) {
  const [hovered, hover] = useHover(label, active);
  const screen = useMemo(
    () =>
      textTexture(
        [
          { text: exhibit.eyebrow, size: 44, color: "#c9d6e8", label: true, gapAfter: 34 },
          { text: exhibit.title, size: 124, font: "serif", color: "#ffffff", gapAfter: 30 },
          { text: exhibit.subtitle, size: 52, color: "#dbe4f0", gapAfter: 82 },
          { text: "Tap to ask a question", size: 44, color: "#ffffff", label: true },
        ],
        { width: 1536, height: 900, background: COLORS.accent, padding: 110, align: "center" },
      ),
    [exhibit],
  );
  useEffect(() => () => screen.dispose(), [screen]);
  return (
    <group position={exhibit.position} onClick={active ? onClick : undefined} {...hover}>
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

/** A slide between two stops inside the same room. */
interface Walk {
  startPos: Vector3;
  endPos: Vector3;
  from: Heading;
  to: Heading;
  t: number;
  duration: number;
}

const headingTo = (from: Vector3, to: Vector3): Heading => {
  const d = to.clone().sub(from);
  return { yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / (d.length() || 1)) };
};

/** Turns from one heading towards another the short way round. */
const mixHeading = (a: Heading, b: Heading, w: number): Heading => ({
  yaw: a.yaw + wrapAngle(b.yaw - a.yaw) * w,
  pitch: a.pitch + (b.pitch - a.pitch) * w,
});

/**
 * Moves the camera to the current stop: a smooth slide along the same wall, or an instant jump
 * while the gallery is faded out. Pulls back on narrow screens so the exhibit fits.
 */
function CameraRig({
  rooms,
  stop,
  reducedMotion,
  instant,
  closer,
  inset,
}: {
  rooms: Room[];
  stop: Exhibit;
  reducedMotion: boolean;
  instant: boolean;
  closer: boolean;
  inset: { top: number; bottom: number };
}) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const get = useThree((state) => state.get);
  const { width, height } = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const look = useRef<Vector3 | null>(null);
  const glide = useRef<Walk | null>(null);
  // The free part of the screen, between the tabs and the caption.
  const free = Math.max(1, height - inset.top - inset.bottom);
  const share = free / height;
  const isPortrait = width / height < 0.75;
  const targetFov = isPortrait ? (stop.kind === "intro" ? 65 : stop.kind === "work" ? 66 : 50) : 50;

  // Centre the picture in the free space and widen FOV slightly for portrait Lobby intro.
  useEffect(() => {
    const cam = get().camera as PerspectiveCamera;
    cam.fov = targetFov;
    cam.setViewOffset(width, height, 0, (inset.bottom - inset.top) / 2, width, height);
    cam.updateProjectionMatrix();
    invalidate();
  }, [get, targetFov, width, height, inset.top, inset.bottom, invalidate]);

  const goal = useMemo(() => {
    const target = new Vector3(...stop.camera.target);
    const position = new Vector3(...stop.camera.position);
    // How far back the camera must stand for the exhibit to fill the free space, but no more.
    const view = VIEW[stop.kind];
    const tan = Math.tan((targetFov * Math.PI) / 360);
    const needed = Math.max(view.width / 2 / (tan * (width / height)), view.height / 2 / (tan * share));
    const offsetFromTarget = position.clone().sub(target);
    if (view.exact || needed > offsetFromTarget.length()) position.copy(target).add(offsetFromTarget.setLength(needed));
    if (closer) position.set(...stepCloser(position.toArray() as Vec3, stop.camera.target));
    const room = rooms.find((r) => r.id === stop.room)!;
    position.set(...clampToRoom(room, position.toArray() as Vec3));
    return { position, target };
  }, [stop, width, height, share, targetFov, rooms, closer]);

  useEffect(() => {
    if (!look.current || reducedMotion || instant) {
      camera.position.copy(goal.position);
      look.current = goal.target.clone();
      glide.current = null;
      camera.lookAt(look.current);
      invalidate();
      return;
    }
    const startPos = camera.position.clone();
    const endPos = goal.position.clone();
    const length = startPos.distanceTo(endPos);
    const from = headingTo(camera.position, look.current);
    const to = headingTo(goal.position, goal.target);
    const turn = Math.abs(wrapAngle(to.yaw - from.yaw));
    // Quick but calm: a short slide along a wall, a little longer to turn across the room.
    const duration = Math.min(1.3, Math.max(0.55, 0.45 + length * 0.07, 0.5 + turn * 0.25));
    glide.current = { startPos, endPos, from, to, t: 0, duration };
    invalidate();
  }, [goal, reducedMotion, instant, camera, invalidate]);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    const current = glide.current;
    if (!current || !look.current) return;
    current.t = Math.min(1, current.t + step / current.duration);
    const u = easeInOutSine(current.t);
    camera.position.lerpVectors(current.startPos, current.endPos, u);
    const heading = mixHeading(current.from, current.to, u);
    look.current.set(
      camera.position.x + Math.sin(heading.yaw) * Math.cos(heading.pitch) * 4,
      camera.position.y + Math.sin(heading.pitch) * 4,
      camera.position.z + Math.cos(heading.yaw) * Math.cos(heading.pitch) * 4,
    );
    if (current.t >= 1) {
      camera.position.copy(current.endPos);
      look.current.copy(goal.target);
      glide.current = null;
    }
    camera.lookAt(look.current);
    if (glide.current) invalidate();
  });

  return null;
}
