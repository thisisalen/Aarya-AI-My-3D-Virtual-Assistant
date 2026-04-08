import React, { useEffect } from 'react';
import { useGLTF } from '@react-three/drei';

/**
 * Living Room 3D Background
 * Loads and displays the living room environment
 */
export const LivingRoom = () => {
    // Use lowercase filename as verified in public/models
    const { scene } = useGLTF('/models/livingroom.glb');

    useEffect(() => {
        if (scene) {
            console.log("Living Room model loaded successfully");
        }
    }, [scene]);

    return (
        <primitive
            object={scene}
            scale={2.5}  // Natural room scale
            position={[0, -1.5, 0]}  // Room at origin
            rotation={[0, Math.PI, 0]}  // Rotated 180° to show interior
        />
    );
};

// Preload to start loading immediately
useGLTF.preload('/models/livingroom.glb');
