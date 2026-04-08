import React, { Suspense, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, Html } from '@react-three/drei';
import { Avatar } from './Avatar';
import { LivingRoom } from './LivingRoom';

interface ExperienceProps {
    currentEmotion?: string;
    isSpeaking?: boolean;
    audioSrc?: string | null;
    lipSync?: any | null;
    onSpeechEnd?: () => void;
    modelUrl?: string;
    specialAnimation?: string;
    backgroundColor?: 'default' | 'blue' | 'green';
    controlsEnabled?: boolean;
}

// Simple loading component without hooks
function Loader() {
    return (
        <Html center>
            <div className="flex flex-col items-center justify-center bg-black/80 p-6 rounded-xl border border-white/20 backdrop-blur-md">
                <div className="text-white text-xl font-bold mb-2">Loading 3D Environment...</div>
                <div className="w-48 h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-500 animate-pulse" style={{ width: '100%' }} />
                </div>
                <div className="text-gray-400 text-xs mt-4">Loading models (this may take a minute)...</div>
            </div>
        </Html>
    );
}

// Camera controller to set perfect front view
function CameraController() {
    const { camera } = useThree();

    useEffect(() => {
        // Angled view matching reference image - extra panned down
        camera.position.set(-1.0, 0.6, 1.8);  // Synced with user change
        camera.lookAt(0, 0.0, 0.2);  // Looking even lower
    }, [camera]);

    return null;
}

const Experience: React.FC<ExperienceProps> = ({
    currentEmotion,
    isSpeaking,
    audioSrc,
    lipSync,
    onSpeechEnd,
    modelUrl,
    specialAnimation,
    backgroundColor = 'default',
    controlsEnabled = false
}) => {

    // Determine scene background color based on setting
    const getSceneColor = () => {
        switch (backgroundColor) {
            case 'blue':
                return '#0066CC'; // Chroma key blue
            case 'green':
                return '#00FF00'; // Chroma key green
            default:
                return undefined; // Use default scene background
        }
    };

    const sceneColor = getSceneColor();

    return (
        <div className="w-full h-full relative z-0 pointer-events-auto">
            {/* Angled interior view - panned down */}
            <Canvas
                shadows
                camera={{ position: [-1.0, 0.5, 1.8], fov: 60, near: 0.1 }}
                gl={{ preserveDrawingBuffer: true }}
                style={{ background: sceneColor || 'transparent' }}
            >
                <CameraController />

                {/* Conditional Scene Elements based on Background Color */}
                {backgroundColor === 'default' ? (
                    <>
                        {/* Ambient Lighting for living room */}
                        <ambientLight intensity={0.8} />

                        {/* Main Key Light (simulating window/ceiling light) */}
                        <directionalLight
                            position={[5, 8, 3]}
                            intensity={1.2}
                            castShadow
                            shadow-mapSize-width={2048}
                            shadow-mapSize-height={2048}
                        />

                        {/* Fill Light (softer, from the side) */}
                        <pointLight position={[-3, 3, 2]} intensity={0.6} color="#ffeedd" />

                        {/* Warm ambient light for cozy living room feel */}
                        <pointLight position={[0, 2, -3]} intensity={0.4} color="#ffddaa" />

                        {/* Environment lighting */}
                        <Environment preset="apartment" />
                    </>
                ) : (
                    <>
                        {/* Simple lighting for chroma key mode */}
                        <ambientLight intensity={1.0} />
                        <directionalLight position={[5, 5, 5]} intensity={0.8} />
                    </>
                )}

                {/* Add Loading Screen */}
                <Suspense fallback={<Loader />}>
                    {/* Living Room Background - Only show when not using chroma key */}
                    {backgroundColor === 'default' && <LivingRoom />}

                    {/* Avatar centered in the living room */}
                    <group position={[0, 0.4, 0.2]} rotation={[0, 0, 0]}>
                        <Avatar
                            currentEmotion={currentEmotion}
                            isSpeaking={isSpeaking}
                            audioSrc={audioSrc}
                            lipSync={lipSync}
                            onSpeechEnd={onSpeechEnd}
                            modelUrl={modelUrl}
                            specialAnimation={specialAnimation}
                        />
                    </group>
                </Suspense>

                {/* Soft shadows for realism - Only in default mode */}
                {backgroundColor === 'default' && (
                    <ContactShadows
                        opacity={0.3}
                        scale={12}
                        blur={2}
                        far={4}
                        resolution={512}
                        color="#000000"
                    />
                )}

                {/* Camera controls - Touch-enabled for mobile */}
                <OrbitControls
                    enabled={controlsEnabled}
                    target={[0, 0, 0]}
                    enablePan={true}
                    panSpeed={1.5}
                    minDistance={2.0}
                    maxDistance={25}
                    enableZoom={true}
                    zoomSpeed={1.0}
                    rotateSpeed={0.8}
                    enableDamping={true}
                    dampingFactor={0.05}
                    enableRotate={true}
                    mouseButtons={{
                        LEFT: 0,   // ROTATE
                        MIDDLE: 1, // DOLLY
                        RIGHT: 2   // PAN
                    }}
                />
            </Canvas>
        </div>
    );
};

export default Experience;
