"use client";

import { RoundedBox, useTexture } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { type PerspectiveCamera, Vector3 } from "three";
import { type Exhibit, HALL, hallEndZ } from "@/lib/gallery/exhibits";
import { COLORS, floorTexture, textTexture } from "./textures";

interface SceneProps {
  exhibits: Exhibit[];
  index: number;
  onSelect: (index: number) => void;
  reducedMotion: boolean;
}

/** The width of each kind of exhibit that must fit on screen, in metres. */
const VIEW_WIDTH: Record<Exhibit["kind"], number> = { intro: 0, project: 3.7, work: 2.6, ai: 3.4 };

/** Room the info card takes up, so exhibits are framed in the space that is left. */
function cardInset(width: number, height: number) {
  if (width > 640) return { x: Math.min(480, width * 0.45), y: 0 };
  return { x: 0, y: height * 0.38 };
}

export default function Scene({ exhibits, index, onSelect, reducedMotion }: SceneProps) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ fov: 50, near: 0.1, far: 80, position: exhibits[0].camera.position }}
      gl={{ antialias: true }}
      aria-hidden
    >
      <color attach="background" args={[COLORS.wall]} />
      <fog attach="fog" args={[COLORS.wall, 18, 55]} />
      <hemisphereLight args={["#ffffff", "#f1ece3", 1.9]} />
      <directionalLight position={[3, 8, 4]} intensity={0.9} />
      <ambientLight intensity={0.55} />
      <Hall exhibits={exhibits} />
      <Suspense fallback={null}>
        {exhibits.map((exhibit, i) => {
          const select = (event: ThreeEvent<MouseEvent>) => {
            event.stopPropagation();
            // A drag or swipe is not a click.
            if (event.delta > 8) return;
            onSelect(i);
          };
          switch (exhibit.kind) {
            case "project":
              return <ProjectFrame key={exhibit.id} exhibit={exhibit} onClick={select} />;
            case "work":
              return (
                <WorkPlinth
                  key={exhibit.id}
                  exhibit={exhibit}
                  shape={exhibits.slice(0, i).filter((e) => e.kind === "work").length}
                  onClick={select}
                />
              );
            case "ai":
              return <Kiosk key={exhibit.id} exhibit={exhibit} onClick={select} />;
            default:
              return null;
          }
        })}
      </Suspense>
      <CameraRig stop={exhibits[index]} reducedMotion={reducedMotion} />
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

function Hall({ exhibits }: { exhibits: Exhibit[] }) {
  const endZ = hallEndZ(exhibits);
  const length = HALL.startZ - endZ;
  const midZ = (HALL.startZ + endZ) / 2;
  const floor = useMemo(() => {
    const texture = floorTexture();
    texture.repeat.set(HALL.width / 4, length / 4);
    return texture;
  }, [length]);
  const title = useMemo(
    () =>
      textTexture(
        [
          { text: exhibits[0].title, size: 120, font: "serif", gapAfter: 24 },
          { text: exhibits[0].subtitle, size: 44, color: COLORS.accent, label: true },
        ],
        { width: 1600, height: 400, background: COLORS.wall, padding: 70, align: "center" },
      ),
    [exhibits],
  );
  const lights = Array.from({ length: Math.ceil(length / 6) }, (_, i) => HALL.startZ - 3 - i * 6);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, midZ]}>
        <planeGeometry args={[HALL.width, length]} />
        <meshStandardMaterial map={floor} roughness={0.85} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, HALL.height, midZ]}>
        <planeGeometry args={[HALL.width, length]} />
        <meshStandardMaterial color={COLORS.ceiling} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh rotation-y={(-side * Math.PI) / 2} position={[(side * HALL.width) / 2, HALL.height / 2, midZ]}>
            <planeGeometry args={[length, HALL.height]} />
            <meshStandardMaterial color={COLORS.wall} />
          </mesh>
          {/* Skirting board in the accent colour. */}
          <mesh position={[side * (HALL.width / 2 - 0.02), 0.06, midZ]}>
            <boxGeometry args={[0.04, 0.12, length]} />
            <meshStandardMaterial color={COLORS.accent} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, HALL.height / 2, endZ]}>
        <planeGeometry args={[HALL.width, HALL.height]} />
        <meshStandardMaterial color={COLORS.wall} />
      </mesh>
      <mesh position={[0, 3.35, endZ + 0.01]}>
        <planeGeometry args={[3.6, 0.9]} />
        <meshBasicMaterial map={title} toneMapped={false} />
      </mesh>
      <mesh rotation-y={Math.PI} position={[0, HALL.height / 2, HALL.startZ]}>
        <planeGeometry args={[HALL.width, HALL.height]} />
        <meshStandardMaterial color={COLORS.wall} />
      </mesh>
      {lights.map((z) =>
        [-2.4, 2.4].map((x) => (
          <mesh key={`${x}${z}`} position={[x, HALL.height - 0.02, z]}>
            <boxGeometry args={[0.18, 0.03, 2.4]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        )),
      )}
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

function ProjectFrame({ exhibit, onClick }: { exhibit: Exhibit; onClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const screenshot = useTexture(exhibit.image!);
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

/** A small shape on each plinth hints at the story: a phone app, a queue of events, a 3D kitchen. */
function Sculpture({ shape }: { shape: number }) {
  const accent = <meshStandardMaterial color={COLORS.accent} roughness={0.45} />;
  switch (shape % 3) {
    case 0:
      return (
        <group position={[0, 0.42, 0]} rotation-y={-0.35}>
          <RoundedBox args={[0.42, 0.8, 0.06]} radius={0.05}>
            {accent}
          </RoundedBox>
          <mesh position={[0, 0.02, 0.031]}>
            <planeGeometry args={[0.34, 0.62]} />
            <meshStandardMaterial color={COLORS.accentSoft} />
          </mesh>
        </group>
      );
    case 1:
      // Events flow along an even queue instead of piling up.
      return (
        <group position={[-0.36, 0.12, 0]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[i * 0.18, 0, 0]}>
              <boxGeometry args={[0.12, 0.12, 0.12]} />
              {accent}
            </mesh>
          ))}
          <mesh position={[0.36, 0.2, 0]}>
            <boxGeometry args={[0.98, 0.04, 0.2]} />
            <meshStandardMaterial color={COLORS.accentSoft} />
          </mesh>
        </group>
      );
    default:
      // A little L-shaped run of kitchen units.
      return (
        <group position={[0, 0.12, 0]} rotation-y={0.5}>
          {[-0.28, 0, 0.28].map((x) => (
            <mesh key={x} position={[x, 0.01, 0]}>
              <boxGeometry args={[0.26, 0.26, 0.26]} />
              {accent}
            </mesh>
          ))}
          <mesh position={[0.28, 0.01, -0.28]}>
            <boxGeometry args={[0.26, 0.26, 0.26]} />
            {accent}
          </mesh>
          <mesh position={[0, 0.38, -0.2]}>
            <torusGeometry args={[0.22, 0.02, 12, 48]} />
            <meshStandardMaterial color={COLORS.accent} wireframe />
          </mesh>
        </group>
      );
  }
}

function WorkPlinth({
  exhibit,
  shape,
  onClick,
}: {
  exhibit: Exhibit;
  shape: number;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const plaque = usePlaque(exhibit, 1024, 520);
  return (
    <group position={exhibit.position} rotation-y={exhibit.rotationY} onClick={onClick} {...pointer}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.1, 1.0, 1.1]} />
        <meshStandardMaterial color={COLORS.plinth} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.52, 0.552]}>
        <planeGeometry args={[0.98, 0.5]} />
        <meshBasicMaterial map={plaque} toneMapped={false} />
      </mesh>
      <group position={[0, 1.0, 0]}>
        <Sculpture shape={shape} />
      </group>
    </group>
  );
}

function Kiosk({ exhibit, onClick }: { exhibit: Exhibit; onClick: (e: ThreeEvent<MouseEvent>) => void }) {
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

/** Glides the camera to the current stop, and pulls back on narrow screens so the exhibit fits. */
function CameraRig({ stop, reducedMotion }: { stop: Exhibit; reducedMotion: boolean }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const { width, height } = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const look = useRef<Vector3 | null>(null);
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
    position.x = Math.max(-HALL.width / 2 + 0.3, Math.min(HALL.width / 2 - 0.3, position.x));
    return { position, target };
  }, [stop, aspect, camera.fov]);

  useEffect(() => {
    if (!look.current || reducedMotion) {
      camera.position.copy(goal.position);
      look.current = goal.target.clone();
      camera.lookAt(look.current);
    }
    invalidate();
  }, [goal, reducedMotion, camera, invalidate]);

  useFrame((_, delta) => {
    if (!look.current) return;
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 2.4);
    camera.position.lerp(goal.position, k);
    look.current.lerp(goal.target, k);
    camera.lookAt(look.current);
    if (camera.position.distanceTo(goal.position) > 0.003 || look.current.distanceTo(goal.target) > 0.003) {
      invalidate();
    }
  });

  return null;
}
