"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { CanvasTexture, Group } from "three";
import { buildDecor, type Plant as PlantSpot, skylightsFor, type Walker, walkerAt, type Window } from "@/lib/gallery/decor";
import { type Room, type RoomId, WALL_HEIGHT } from "@/lib/gallery/exhibits";
import { COLORS, skyTexture } from "./textures";

const FRAME = "#e2e6ee";
const LEAF = ["#6f9a7a", "#5c8a69", "#7fa889"];

/** Openings in the ceiling with a soft sky above. */
export function Skylights({ room, sky }: { room: Room; sky: CanvasTexture }) {
  return (
    <group>
      {skylightsFor(room).map(({ x, z, width, depth }) => (
        <group key={`${x}${z}`} position={[x, WALL_HEIGHT - 0.01, z]}>
          <mesh rotation-x={Math.PI / 2}>
            <planeGeometry args={[width, depth]} />
            <meshBasicMaterial map={sky} toneMapped={false} />
          </mesh>
          {/* A shallow white frame round the opening. */}
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[(side * width) / 2, -0.08, 0]}>
                <boxGeometry args={[0.12, 0.16, depth + 0.12]} />
                <meshStandardMaterial color={FRAME} />
              </mesh>
              <mesh position={[0, -0.08, (side * depth) / 2]}>
                <boxGeometry args={[width, 0.16, 0.12]} />
                <meshStandardMaterial color={FRAME} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

function WindowPane({ window: w, sky }: { window: Window; sky: CanvasTexture }) {
  const bar = (key: string, x: number, y: number, width: number, height: number) => (
    <mesh key={key} position={[x, y, 0.04]}>
      <boxGeometry args={[width, height, 0.08]} />
      <meshStandardMaterial color={COLORS.accent} roughness={0.6} />
    </mesh>
  );
  const { width, height } = w;
  return (
    <group position={w.position} rotation-y={w.rotationY}>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      {bar("top", 0, height / 2, width + 0.1, 0.1)}
      {bar("bottom", 0, -height / 2, width + 0.1, 0.1)}
      {bar("left", -width / 2, 0, 0.1, height)}
      {bar("right", width / 2, 0, 0.1, height)}
      {bar("mullion", 0, 0, 0.05, height)}
      {bar("transom", 0, height * 0.2, width, 0.05)}
      {/* A white sill. */}
      <mesh position={[0, -height / 2 - 0.06, 0.12]}>
        <boxGeometry args={[width + 0.3, 0.06, 0.26]} />
        <meshStandardMaterial color={COLORS.plinth} />
      </mesh>
    </group>
  );
}

/** A white pot with a low-poly bush in it. */
function Plant({ plant, seed }: { plant: PlantSpot; seed: number }) {
  const { x, z, size } = plant;
  const potHeight = 0.35 * size;
  const leaves = Array.from({ length: 5 }, (_, i) => {
    const angle = seed + (i * Math.PI * 2) / 5;
    const r = i === 0 ? 0 : 0.18 * size;
    return {
      position: [Math.cos(angle) * r, potHeight + (i === 0 ? 0.55 : 0.32 + (i % 2) * 0.18) * size, Math.sin(angle) * r] as const,
      radius: (i === 0 ? 0.3 : 0.22) * size,
      color: LEAF[(i + seed) % LEAF.length],
    };
  });
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, potHeight / 2, 0]}>
        <cylinderGeometry args={[0.24 * size, 0.18 * size, potHeight, 48]} />
        <meshStandardMaterial color={COLORS.plinth} roughness={0.8} />
      </mesh>
      {leaves.map((leaf, i) => (
        <mesh key={i} position={[...leaf.position]} rotation-y={seed + i}>
          <icosahedronGeometry args={[leaf.radius, 1]} />
          <meshStandardMaterial color={leaf.color} flatShading roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/** A simple, faceless figure strolling slowly about. Stands still when motion is reduced or in another room. */
function Person({ walker, active, animate }: { walker: Walker; active: boolean; animate: boolean }) {
  const group = useRef<Group>(null);
  const body = useRef<Group>(null);
  const legs = useRef<(Group | null)[]>([]);
  const turned = useRef<number | null>(null);
  const initial = useMemo(() => walkerAt(walker, 0), [walker]);

  useEffect(() => {
    if (animate || !group.current || !body.current) return;
    group.current.position.set(initial.x, 0, initial.z);
    group.current.rotation.y = initial.heading;
    turned.current = initial.heading;
    body.current.position.y = 0;
    legs.current.forEach((leg) => {
      if (leg) leg.rotation.x = 0;
    });
  }, [animate, initial]);

  useFrame((state, delta) => {
    if (!active || !group.current || !body.current) return;
    const t = state.clock.elapsedTime;
    const { x, z, heading, moving } = walkerAt(walker, t);
    group.current.position.set(x, 0, z);
    // Turn round gently at each end rather than snapping.
    const current = turned.current ?? heading;
    const diff = Math.atan2(Math.sin(heading - current), Math.cos(heading - current));
    turned.current = current + diff * Math.min(1, Math.min(delta, 0.1) * 3);
    group.current.rotation.y = turned.current;
    const stride = moving ? Math.sin(t * 5.5) : 0;
    body.current.position.y = moving ? Math.abs(stride) * 0.03 : 0;
    legs.current.forEach((leg, i) => {
      if (leg) leg.rotation.x = stride * 0.35 * (i === 0 ? 1 : -1);
    });
  });

  return (
    <group ref={group} position={[initial.x, 0, initial.z]} rotation-y={initial.heading}>
      <group ref={body}>
        <mesh position={[0, 1.2, 0]}>
          <capsuleGeometry args={[0.19, 0.55, 12, 32]} />
          <meshStandardMaterial color={walker.color} roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.72, 0]}>
          <sphereGeometry args={[0.13, 40, 28]} />
          <meshStandardMaterial color={walker.color} roughness={0.85} />
        </mesh>
      </group>
      {[-0.09, 0.09].map((dx, i) => (
        // Each leg swings from the hip.
        <group key={dx} position={[dx, 0.86, 0]} ref={(g) => void (legs.current[i] = g)}>
          <mesh position={[0, -0.43, 0]}>
            <capsuleGeometry args={[0.07, 0.62, 8, 20]} />
            <meshStandardMaterial color={COLORS.accent} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Windows, plants and people, laid out by `buildDecor`. Skylights are part of each room. */
export function Decor({ rooms, activeRoom, animate }: { rooms: Room[]; activeRoom: RoomId; animate: boolean }) {
  const decor = useMemo(() => buildDecor(rooms), [rooms]);
  const windowSky = useMemo(() => skyTexture("window"), []);
  const invalidate = useThree((state) => state.invalidate);
  const hasActiveWalker = animate && decor.walkers.some((w) => w.room === activeRoom);

  useEffect(() => () => windowSky.dispose(), [windowSky]);

  useEffect(() => {
    invalidate();
  }, [animate, activeRoom, invalidate]);

  useEffect(() => {
    if (!hasActiveWalker) return;
    invalidate();
    const id = window.setInterval(() => {
      if (!document.hidden) invalidate();
    }, 40);
    const onVisibility = () => {
      if (!document.hidden) invalidate();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [hasActiveWalker, invalidate]);

  return (
    <group>
      {decor.windows.map((w) => (
        <WindowPane key={w.position.join()} window={w} sky={windowSky} />
      ))}
      {decor.plants.map((plant, i) => (
        <Plant key={`${plant.x}${plant.z}`} plant={plant} seed={i} />
      ))}
      {decor.walkers.map((walker) => (
        <Person
          key={walker.from.join()}
          walker={walker}
          active={animate && walker.room === activeRoom}
          animate={animate}
        />
      ))}
    </group>
  );
}
