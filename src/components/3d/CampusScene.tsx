import React, { useRef, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Building, ViewOverlay, Room } from '../../types';
import { BuildingMesh } from './BuildingMesh';

interface CampusSceneProps {
  buildings: Building[];
  selectedBuilding: Building | null;
  activeOverlay: ViewOverlay;
  onSelectBuilding: (building: Building) => void;
  showFloorsMode?: boolean;
  rooms?: Room[];
  onSelectRoom?: (room: Room) => void;
}

const GroundAndRoads: React.FC = () => {
  return (
    <group>
      {/* Grass Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#0b192c" roughness={0.9} />
      </mesh>

      {/* Grid Floor Overlay for Tech Aesthetic */}
      <gridHelper args={[100, 50, '#334155', '#1e293b']} position={[0, 0, 0]} />

      {/* Main Campus Road Loop */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[24, 28, 48]} />
        <meshBasicMaterial color="#1e293b" />
      </mesh>

      {/* Main Walkway Spine */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[4, 52]} />
        <meshBasicMaterial color="#334155" />
      </mesh>

      {/* Green Parks / Lawns */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-28, 0.02, 20]}>
        <planeGeometry args={[12, 10]} />
        <meshStandardMaterial color="#064e3b" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[28, 0.02, -20]}>
        <planeGeometry args={[10, 12]} />
        <meshStandardMaterial color="#064e3b" roughness={0.8} />
      </mesh>

      {/* Decorative Low-poly Trees */}
      {[-28, -26, 26, 28].map((x, i) =>
        [-22, 22, -6, 6].map((z, j) => (
          <group key={`${i}-${j}`} position={[x, 0, z]}>
            <mesh position={[0, 0.8, 0]}>
              <coneGeometry args={[0.7, 1.6, 5]} />
              <meshStandardMaterial color="#059669" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.15, 0.15, 0.4, 5]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
          </group>
        ))
      )}
    </group>
  );
};

export const CampusScene: React.FC<CampusSceneProps> = ({
  buildings,
  selectedBuilding,
  activeOverlay,
  onSelectBuilding,
  showFloorsMode,
  rooms = [],
  onSelectRoom
}) => {
  const controlsRef = useRef<any>(null);

  // Smoothly move camera target when a building is selected
  useEffect(() => {
    if (controlsRef.current && selectedBuilding) {
      const [x, y, z] = selectedBuilding.position;
      controlsRef.current.target.set(x, y + 1, z);
      controlsRef.current.update();
    }
  }, [selectedBuilding]);

  return (
    <div className="w-full h-full relative bg-slate-950">
      <Canvas
        camera={{ position: [20, 34, 44], fov: 45 }}
        shadows
        gl={{ antialias: true, alpha: false }}
      >
        <color attach="background" args={['#030712']} />
        <ambientLight intensity={0.8} />
        <directionalLight
          position={[30, 50, 20]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-20, 20, -20]} intensity={0.5} color="#38bdf8" />

        {/* Environment Terrain & Ground */}
        <GroundAndRoads />

        {/* Render Campus Buildings */}
        {buildings.map((b) => (
          <BuildingMesh
            key={b.id}
            building={b}
            isSelected={selectedBuilding?.id === b.id}
            activeOverlay={activeOverlay}
            onSelect={onSelectBuilding}
            showFloorsMode={selectedBuilding?.id === b.id && showFloorsMode}
            rooms={rooms}
            onSelectRoom={onSelectRoom}
          />
        ))}

        <OrbitControls
          ref={controlsRef}
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          maxPolarAngle={Math.PI / 2.1} // Prevent dipping below ground
          minDistance={10}
          maxDistance={80}
        />
      </Canvas>
    </div>
  );
};
