'use client';

import { memo, useMemo, useRef } from 'react';
import { usePathname } from 'next/navigation';

import { modelPaths } from '@/constants';
import { useFBX } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import tw from 'tailwind-styled-components';
import { Group, MeshStandardMaterial, Object3D } from 'three';

import { createColoredModel } from '@/lib/utils/model';

import Lighting from '@/components/common/Lighting';

interface FloatingPieceConfig {
  modelIndex: number;
  isWhite: boolean;
  initialPosition: [number, number, number];
  initialRotation: [number, number, number];
  movementSpeed: [number, number];
  rotationSpeed: [number, number, number];
}

interface FloatingModelProps {
  prototype: Object3D;
  config: FloatingPieceConfig;
}

const usePreloadedModels = () => {
  const rook = useFBX(modelPaths[0]);
  const knight = useFBX(modelPaths[1]);
  const bishop = useFBX(modelPaths[2]);
  const pawn = useFBX(modelPaths[3]);

  return useMemo(() => [rook, knight, bishop, pawn], [rook, knight, bishop, pawn]);
};

const FloatingModel = ({ prototype, config }: FloatingModelProps) => {
  const ref = useRef<Group>(null);
  const { viewport } = useThree();
  const instance = useMemo(() => prototype.clone(), [prototype]);
  const currentSpeed = useRef<[number, number]>([...config.movementSpeed]);

  useFrame((_, rawDelta) => {
    if (!ref.current) return;

    const delta = Math.min(rawDelta, 0.05) * 60;
    const modelSpeed = currentSpeed.current;
    const halfW = (viewport.width * 3.25) / 2;
    const halfH = (viewport.height * 3) / 2;

    if (ref.current.position.x <= -halfW || ref.current.position.x >= halfW) {
      modelSpeed[0] *= -1;
    }
    if (ref.current.position.y <= -halfH || ref.current.position.y >= halfH) {
      modelSpeed[1] *= -1;
    }

    ref.current.position.x += modelSpeed[0] * delta;
    ref.current.position.y += modelSpeed[1] * delta;

    ref.current.rotation.x += config.rotationSpeed[0] * delta;
    ref.current.rotation.y += config.rotationSpeed[1] * delta;
    ref.current.rotation.z += config.rotationSpeed[2] * delta;
  });

  return (
    <group ref={ref} position={config.initialPosition} rotation={config.initialRotation}>
      <primitive object={instance} scale={0.0025} />
    </group>
  );
};

const BackgroundPieces = memo(() => {
  const { viewport } = useThree();
  const models = usePreloadedModels();
  const initialViewportRef = useRef({ width: viewport.width, height: viewport.height });

  // Build 4 models x 2 colors once so all 20 floating pieces share geometries,
  // materials, and full FBX node transforms (scale/rotation/position).
  const prototypes = useMemo(() => {
    const whiteMaterial = new MeshStandardMaterial({ color: '#e7e2d9', roughness: 0.2, metalness: 0.3 });
    const blackMaterial = new MeshStandardMaterial({ color: '#121212', roughness: 0.2, metalness: 0.3 });

    return {
      white: models.map(model => createColoredModel(model, '#e7e2d9', whiteMaterial)),
      black: models.map(model => createColoredModel(model, '#121212', blackMaterial)),
    };
  }, [models]);

  const configs = useMemo<FloatingPieceConfig[]>(() => {
    const { width, height } = initialViewportRef.current;
    const randomRotation = (): number => Math.random() * Math.PI * 2;
    const randomSpeed = (factor: number = 1): number => (Math.random() - 0.5) * (factor / 100);

    return Array.from({ length: 20 }).map(() => ({
      modelIndex: Math.floor(Math.random() * models.length),
      isWhite: Math.round(Math.random()) === 1,
      initialPosition: [(Math.random() - 0.5) * width * 3.25, (Math.random() - 0.5) * height * 3, Math.random() * 10 - 20],
      initialRotation: [randomRotation(), randomRotation(), randomRotation()],
      movementSpeed: [randomSpeed(3), randomSpeed(3)],
      rotationSpeed: [randomSpeed(), randomSpeed(), randomSpeed()],
    }));
  }, [models.length]);

  return (
    <group>
      {configs.map((config, i) => {
        const prototype = config.isWhite ? prototypes.white[config.modelIndex] : prototypes.black[config.modelIndex];
        return <FloatingModel key={`floating-model-${i}`} prototype={prototype} config={config} />;
      })}
    </group>
  );
});

const BackgroundScene = () => {
  const pathname = usePathname();
  const isRoomRoute = pathname?.startsWith('/room');

  return (
    <SceneContainer>
      {!isRoomRoute && (
        <Canvas dpr={[1, 1.5]} gl={{ antialias: false, powerPreference: 'low-power', toneMappingExposure: 1.28 }}>
          <fog attach="fog" args={['#02191d', 12, 30]} />
          <BackgroundPieces />
          <Lighting />
        </Canvas>
      )}
    </SceneContainer>
  );
};

BackgroundPieces.displayName = 'BackgroundPieces';
export default BackgroundScene;

const SceneContainer = tw.div`
  pointer-events-none
  absolute
  left-0
  top-0
  -z-10
  h-screen
  w-screen
  bg-[radial-gradient(circle_at_center,_rgba(45,185,205,0.22)_0%,_rgba(20,65,78,0.22)_32%,_rgba(10,24,30,0.42)_68%,_rgba(6,14,18,0.72)_100%),radial-gradient(circle_at_top,_rgba(120,220,235,0.08),_transparent_38%)]
`;
