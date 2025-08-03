"use client"

import { useRef, useEffect, useState, Suspense } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { OrbitControls, Environment, Grid, Html } from "@react-three/drei"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Play, Pause, RotateCcw, Settings, Eye, Camera, Lightbulb } from "lucide-react"
import * as THREE from "three"
import type { RobotParameters } from "@/types/robot"

interface SimulationViewerProps {
  parameters: RobotParameters
  code: string
}

interface RobotArmProps {
  parameters: RobotParameters
  jointAngles: number[]
  isAnimating: boolean
}

function RobotArm({ parameters, jointAngles, isAnimating }: RobotArmProps) {
  const groupRef = useRef<THREE.Group>(null)
  const jointRefs = useRef<THREE.Group[]>([])

  useFrame((state) => {
    if (isAnimating && groupRef.current) {
      // Subtle base rotation during animation
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1
    }
  })

  // Create joint references
  useEffect(() => {
    jointRefs.current = jointRefs.current.slice(0, parameters.joints)
  }, [parameters.joints])

  const linkColors = [
    "#ef4444", // red
    "#f97316", // orange
    "#eab308", // yellow
    "#22c55e", // green
    "#3b82f6", // blue
    "#8b5cf6", // purple
  ]

  return (
    <group ref={groupRef}>
      {/* Base */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.15, 0.2, 0.1, 16]} />
        <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Base plate */}
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.02, 16]} />
        <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Robot arm segments */}
      {parameters.linkLengths.map((length, index) => {
        const angle = (jointAngles[index] || 0) * (Math.PI / 180)
        const prevLength = parameters.linkLengths.slice(0, index).reduce((sum, l) => sum + l, 0)
        const yPosition = parameters.baseHeight + index * 0.05

        return (
          <group
            key={index}
            ref={(el) => {
              if (el) jointRefs.current[index] = el
            }}
            position={[prevLength, yPosition, 0]}
            rotation={[0, 0, angle]}
          >
            {/* Joint */}
            <mesh position={[0, 0, 0]}>
              <sphereGeometry args={[0.04, 16, 16]} />
              <meshStandardMaterial
                color={linkColors[index % linkColors.length]}
                metalness={0.7}
                roughness={0.3}
                emissive={linkColors[index % linkColors.length]}
                emissiveIntensity={0.1}
              />
            </mesh>

            {/* Link */}
            <mesh position={[length / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.02, 0.025, length, 8]} />
              <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.2} />
            </mesh>

            {/* Joint label */}
            <Html position={[0, 0.08, 0]} center>
              <div className="bg-black/70 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
                J{index + 1}: {(jointAngles[index] || 0).toFixed(1)}°
              </div>
            </Html>
          </group>
        )
      })}

      {/* End effector */}
      <mesh
        position={[
          parameters.linkLengths.reduce((sum, l) => sum + l, 0),
          parameters.baseHeight + parameters.joints * 0.05,
          0,
        ]}
      >
        <boxGeometry args={[0.08, 0.06, 0.04]} />
        <meshStandardMaterial
          color="#10b981"
          metalness={0.6}
          roughness={0.4}
          emissive="#10b981"
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Coordinate system at base */}
      <group position={[0, 0.06, 0]}>
        {/* X axis - Red */}
        <mesh position={[0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.002, 0.002, 0.1, 8]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        {/* Y axis - Green */}
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.002, 0.002, 0.1, 8]} />
          <meshBasicMaterial color="#22c55e" />
        </mesh>
        {/* Z axis - Blue */}
        <mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.002, 0.002, 0.1, 8]} />
          <meshBasicMaterial color="#3b82f6" />
        </mesh>
      </group>
    </group>
  )
}

function WorkspaceIndicator({ parameters }: { parameters: RobotParameters }) {
  return (
    <group>
      {/* Workspace boundary circle */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[parameters.reach * 0.0008, parameters.reach * 0.0009, 64]} />
        <meshBasicMaterial color="#6366f1" transparent opacity={0.3} side={THREE.DoubleSide} />
      </mesh>

      {/* Grid */}
      <Grid
        args={[2, 2]}
        position={[0, 0, 0]}
        cellSize={0.1}
        cellThickness={0.5}
        cellColor="#e2e8f0"
        sectionSize={0.5}
        sectionThickness={1}
        sectionColor="#cbd5e1"
        fadeDistance={3}
        fadeStrength={1}
        followCamera={false}
        infiniteGrid={false}
      />
    </group>
  )
}

function CameraController() {
  const { camera } = useThree()

  useEffect(() => {
    camera.position.set(1.5, 1, 1.5)
    camera.lookAt(0, 0.5, 0)
  }, [camera])

  return null
}

export default function SimulationViewer({ parameters, code }: SimulationViewerProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentFrame, setCurrentFrame] = useState(0)
  const [jointAngles, setJointAngles] = useState<number[]>(new Array(parameters.joints).fill(0))
  const [cameraPreset, setCameraPreset] = useState("default")
  const animationRef = useRef<number>()

  const handlePlayPause = () => {
    if (isPlaying) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
      setIsPlaying(false)
    } else {
      setIsPlaying(true)
      animate()
    }
  }

  const animate = () => {
    setCurrentFrame((prev) => (prev + 1) % 360)

    // Smooth sinusoidal animation for joints
    setJointAngles((prev) =>
      prev.map((angle, index) => {
        const baseFreq = 0.002
        const phaseOffset = (index * Math.PI) / 3
        const amplitude = 30 - index * 3 // Decreasing amplitude for outer joints
        return Math.sin(Date.now() * baseFreq + phaseOffset) * amplitude
      }),
    )

    if (isPlaying) {
      animationRef.current = requestAnimationFrame(animate)
    }
  }

  const handleReset = () => {
    setIsPlaying(false)
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
    }
    setCurrentFrame(0)
    setJointAngles(new Array(parameters.joints).fill(0))
  }

  const handleJointChange = (jointIndex: number, value: number[]) => {
    const newAngles = [...jointAngles]
    newAngles[jointIndex] = value[0]
    setJointAngles(newAngles)
  }

  const presetPositions = {
    home: new Array(parameters.joints).fill(0),
    ready: [0, -45, 90, 0, 45, 0].slice(0, parameters.joints),
    extended: [0, 0, 0, 0, 0, 0].slice(0, parameters.joints),
    folded: [0, -90, 135, 0, -45, 0].slice(0, parameters.joints),
  }

  return (
    <div className="flex h-full bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900">
      {/* 3D Viewer */}
      <div className="flex-1 flex flex-col">
        {/* Viewer Header */}
        <div className="p-4 border-b border-white/10 bg-white/5 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold flex items-center gap-2 text-white">
                <Eye className="h-5 w-5 text-blue-400" />
                3D Robot Simulation
              </h3>
              <p className="text-sm text-gray-300">Interactive robotic arm visualization</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-400/30">
                Frame: {currentFrame}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="border-white/20 text-white hover:bg-white/10 bg-transparent"
              >
                <RotateCcw className="h-4 w-4 mr-1" />
                Reset
              </Button>
              <Button
                size="sm"
                onClick={handlePlayPause}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4 mr-1" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-1" />
                    Play
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* 3D Canvas */}
        <div className="flex-1 relative">
          <Canvas
            shadows
            camera={{ position: [1.5, 1, 1.5], fov: 60 }}
            className="bg-gradient-to-b from-slate-900 to-slate-800"
          >
            <CameraController />

            {/* Lighting */}
            <ambientLight intensity={0.4} color="#ffffff" />
            <directionalLight
              position={[5, 5, 5]}
              intensity={1}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              color="#ffffff"
            />
            <pointLight position={[-2, 2, 2]} intensity={0.5} color="#3b82f6" />
            <pointLight position={[2, 1, -2]} intensity={0.3} color="#8b5cf6" />

            {/* Environment */}
            <Environment preset="city" background={false} />

            {/* Scene */}
            <Suspense fallback={null}>
              <WorkspaceIndicator parameters={parameters} />
              <RobotArm parameters={parameters} jointAngles={jointAngles} isAnimating={isPlaying} />
            </Suspense>

            {/* Controls */}
            <OrbitControls
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              minDistance={0.5}
              maxDistance={5}
              target={[0, 0.5, 0]}
            />
          </Canvas>

          {/* Overlay Info */}
          <div className="absolute top-4 left-4 bg-black/40 backdrop-blur-md rounded-xl p-4 shadow-xl border border-white/10">
            <div className="text-sm space-y-2 text-white">
              <div className="font-semibold text-blue-300 flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                {parameters.model}
              </div>
              <div className="text-gray-300">
                Joints: <span className="text-white font-medium">{parameters.joints}</span>
              </div>
              <div className="text-gray-300">
                Payload: <span className="text-white font-medium">{parameters.payload}kg</span>
              </div>
              <div className="text-gray-300">
                Reach: <span className="text-white font-medium">{parameters.reach}mm</span>
              </div>
            </div>
          </div>

          {/* Camera Controls */}
          <div className="absolute top-4 right-4 bg-black/40 backdrop-blur-md rounded-xl p-3 shadow-xl border border-white/10">
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/10 border border-white/20"
                onClick={() => setCameraPreset("front")}
              >
                <Camera className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/10 border border-white/20"
                onClick={() => setCameraPreset("side")}
              >
                <Eye className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/10 border border-white/20"
                onClick={() => setCameraPreset("top")}
              >
                <Lightbulb className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Legend */}
          <div className="absolute bottom-4 left-4 bg-black/40 backdrop-blur-md rounded-xl p-4 shadow-xl border border-white/10">
            <div className="text-sm space-y-2 text-white">
              <div className="font-medium text-blue-300 mb-3">Legend</div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full shadow-lg"></div>
                <span className="text-gray-300">Joints</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-slate-400 rounded-full shadow-lg"></div>
                <span className="text-gray-300">Links</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full shadow-lg"></div>
                <span className="text-gray-300">End Effector</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-1 bg-indigo-400 rounded opacity-50"></div>
                <span className="text-gray-300">Workspace</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Control Panel */}
      <div className="w-80 border-l border-white/10 bg-black/20 backdrop-blur-sm flex flex-col">
        <div className="p-4 border-b border-white/10">
          <h4 className="font-semibold flex items-center gap-2 text-white">
            <Settings className="h-4 w-4 text-purple-400" />
            Joint Control
          </h4>
          <p className="text-sm text-gray-300 mt-1">Adjust individual joint angles</p>
        </div>

        <div className="flex-1 p-4 space-y-6 overflow-y-auto">
          {jointAngles.map((angle, index) => (
            <div key={index} className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-white flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full shadow-lg"
                    style={{
                      backgroundColor: ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6"][index % 6],
                    }}
                  ></div>
                  Joint {index + 1}
                </label>
                <span className="text-sm text-blue-300 font-mono bg-blue-500/20 px-2 py-1 rounded">
                  {angle.toFixed(1)}°
                </span>
              </div>
              <Slider
                value={[angle]}
                onValueChange={(value) => handleJointChange(index, value)}
                min={parameters.jointLimits[index]?.min || -180}
                max={parameters.jointLimits[index]?.max || 180}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-400">
                <span>{parameters.jointLimits[index]?.min || -180}°</span>
                <span>{parameters.jointLimits[index]?.max || 180}°</span>
              </div>
            </div>
          ))}

          <div className="pt-6 border-t border-white/10">
            <h5 className="font-medium mb-4 text-white flex items-center gap-2">
              <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
              Quick Positions
            </h5>
            <div className="space-y-2">
              {Object.entries(presetPositions).map(([name, angles]) => (
                <Button
                  key={name}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-white/5 border-white/20 text-white hover:bg-white/10 hover:border-white/30 capitalize"
                  onClick={() => setJointAngles(angles)}
                >
                  {name} Position
                </Button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10">
            <h5 className="font-medium mb-3 text-white">Animation Speed</h5>
            <Slider defaultValue={[50]} max={100} step={1} className="w-full" />
          </div>
        </div>
      </div>
    </div>
  )
}
