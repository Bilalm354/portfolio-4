"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import { buildDecor, type Plant as PlantSpot, skylightsFor, type Walker, walkerAt, type Window } from "@/lib/gallery/decor";
import { type Room, WALL_HEIGHT } from "@/lib/gallery/exhibits";
import { COLORS, skyTexture } from "./textures";

const FRAME = "#e2e6ee";
const LEAF = ["#6f9a7a", "#5c8a69", "#7fa889"];

/** Openings in the ceiling with a soft sky above. */
export function Skylights({ room }: { room: Room }) {
  const sky = useMemo(() => skyTexture("skylight"), []);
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

function WindowPane({ window: w }: { window: Window }) {
  const sky = useMemo(() => skyTexture("window"), []);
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

/** A simple, faceless figure strolling slowly about. Stands still when motion is reduced. */
function Person({ walker, animate }: { walker: Walker; animate: boolean }) {
  const group = useRef<Group>(null);
  const body = useRef<Group>(null);
  const legs = useRef<(Group | null)[]>([]);
  const invalidate = useThree((state) => state.invalidate);
  const turned = useRef<number | null>(null);

  useFrame((state, delta) => {
    if (!group.current || !body.current) return;
    const t = animate ? state.clock.elapsedTime : 0;
    const { x, z, heading, moving } = walkerAt(walker, t);
    group.current.position.set(x, 0, z);
    // Turn round gently at each end rather than snapping.
    const current = turned.current ?? heading;
    const diff = Math.atan2(Math.sin(heading - current), Math.cos(heading - current));
    turned.current = current + diff * Math.min(1, delta * 3);
    group.current.rotation.y = turned.current;
    const stride = moving ? Math.sin(t * 5.5) : 0;
    body.current.position.y = moving ? Math.abs(stride) * 0.03 : 0;
    legs.current.forEach((leg, i) => {
      if (leg) leg.rotation.x = stride * 0.35 * (i === 0 ? 1 : -1);
    });
    if (animate) invalidate();
  });

  return (
    <group ref={group}>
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
export function Decor({ rooms, animate }: { rooms: Room[]; animate: boolean }) {
  const decor = useMemo(() => buildDecor(rooms), [rooms]);
  return (
    <group>
      {decor.windows.map((w) => (
        <WindowPane key={w.position.join()} window={w} />
      ))}
      {decor.plants.map((plant, i) => (
        <Plant key={`${plant.x}${plant.z}`} plant={plant} seed={i} />
      ))}
      {decor.walkers.map((walker) => (
        <Person key={walker.from.join()} walker={walker} animate={animate} />
      ))}
    </group>
  );
}
