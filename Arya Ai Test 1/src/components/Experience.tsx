
import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import { Avatar } from './Avatar';

interface ExperienceProps {
    currentEmotion?: string;
    isSpeaking?: boolean;
    audioSrc?: string | null;
    lipSync?: any | null;
    onSpeechEnd?: () => void;
    modelUrl: string;
    specialAnimation?: string | null;
}

const Experience: React.FC<ExperienceProps> = ({ currentEmotion, isSpeaking, audioSrc, lipSync, onSpeechEnd, modelUrl, specialAnimation }) => {
    return (
        <div className="w-full h-full relative z-0">
            <Canvas shadows camera={{ position: [0, 0, 5], fov: 30 }}>
                {/* Ambient Lighting */}
                <ambientLight intensity={0.6} />

                {/* Main Key Light */}
                <spotLight
                    position={[5, 10, 7]}
                    angle={0.4}
                    penumbra={1}
                    intensity={1.5}
                    castShadow
                />

                {/* Fill Light (Blue-ish for depth) */}
                <pointLight position={[-5, 5, -5]} intensity={0.5} color="#204080" />

                {/* Back Light (Rim Light) */}
                <spotLight position={[0, 5, -5]} intensity={1} color="#b080ff" angle={0.5} />

                <Environment preset="city" />

                <Suspense fallback={null}>
                    <group position={[0, -1, 0]}>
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

                <ContactShadows position={[0, -3, 0]} opacity={0.4} scale={10} blur={2.5} far={4} resolution={256} color="#000000" />

                <OrbitControls
                    enablePan={false}
                    maxPolarAngle={Math.PI / 2}
                    minDistance={3}
                    maxDistance={8}
                />
            </Canvas>
        </div>
    );
};

export default Experience;
