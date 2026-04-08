
import React, { useEffect, useRef, useState } from 'react';
import { useAnimations, useFBX, useGLTF } from '@react-three/drei';
import { Group } from 'three';

interface AvatarProps {
    currentEmotion?: string;
    isSpeaking?: boolean;
    audioSrc?: string | null;
    lipSync?: any | null;
    onSpeechEnd?: () => void;
    modelUrl: string;
    specialAnimation?: string | null;  // Added for special commands
}

export const Avatar: React.FC<AvatarProps> = ({ currentEmotion = 'neutral', isSpeaking = false, audioSrc, lipSync, onSpeechEnd, modelUrl, specialAnimation = null }) => {
    const group = useRef<Group>(null);
    const headBoneRef = useRef<any>(null);

    // Load Model
    const { scene } = useGLTF(modelUrl);

    // Find head bone for rotation-based expressions
    useEffect(() => {
        scene.traverse((object: any) => {
            if (object.isBone && (
                object.name.toLowerCase().includes('head') ||
                object.name.toLowerCase().includes('neck')
            )) {
                if (!headBoneRef.current || object.name.toLowerCase().includes('head')) {
                    headBoneRef.current = object;
                    console.log('Found head bone:', object.name);
                }
            }
        });
    }, [scene]);

    // Apply head rotation based on emotion (since no blend shapes available)
    useEffect(() => {
        if (!headBoneRef.current) return;

        const head = headBoneRef.current;
        const targetRotation = { x: 0, y: 0, z: 0 };

        // Define head tilts/rotations for each emotion
        switch (currentEmotion) {
            case 'angry':
                targetRotation.x = 0.1; // Slight forward tilt (aggressive)
                targetRotation.z = -0.05; // Slight tilt
                break;
            case 'sad':
                targetRotation.x = -0.15; // Look down
                targetRotation.z = 0.08; // Tilt head slightly
                break;
            case 'laughing':
            case 'happy':
                targetRotation.x = -0.08; // Slight head back (joyful)
                targetRotation.y = 0.05; // Slight turn
                break;
            case 'fear':
            case 'surprised':
                targetRotation.x = -0.12; // Head back (startled)
                targetRotation.y = 0.1; // Look to side
                break;
            default:
                // Neutral - reset to original
                targetRotation.x = 0;
                targetRotation.y = 0;
                targetRotation.z = 0;
        }

        // Smooth animation using lerp
        const animate = () => {
            if (!headBoneRef.current) return;

            const speed = 0.08; // Smooth transition speed
            head.rotation.x += (targetRotation.x - head.rotation.x) * speed;
            head.rotation.y += (targetRotation.y - head.rotation.y) * speed;
            head.rotation.z += (targetRotation.z - head.rotation.z) * speed;

            requestAnimationFrame(animate);
        };

        const animationId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animationId);
    }, [currentEmotion]);

    // Load Animations
    const { animations: idleAnim } = useFBX('/animations/Standing Idle.fbx');
    const { animations: talking0 } = useFBX('/animations/Talking_0.fbx');
    const { animations: talking1 } = useFBX('/animations/Talking_1.fbx');
    const { animations: talking2 } = useFBX('/animations/Talking_2.fbx');
    const { animations: laughing } = useFBX('/animations/Laughing.fbx');
    const { animations: terrified } = useFBX('/animations/Terrified.fbx');
    const { animations: crying } = useFBX('/animations/Crying.fbx');
    const { animations: angry } = useFBX('/animations/Angry.fbx');
    const { animations: dancing } = useFBX('/animations/Rumba Dancing.fbx');
    const { animations: singing } = useFBX('/animations/Singing.fbx');

    // Assign Names
    idleAnim[0].name = 'Idle';
    talking0[0].name = 'Talking0';
    talking1[0].name = 'Talking1';
    talking2[0].name = 'Talking2';
    laughing[0].name = 'Laughing';
    terrified[0].name = 'Terrified';
    crying[0].name = 'Crying';
    angry[0].name = 'Angry';
    dancing[0].name = 'Dancing';
    singing[0].name = 'Singing';

    // Retargeting Helper: forcefully aligns animation tracks with model bones
    const retargetClip = (clip: any) => {
        if (!scene) return;

        // 1. Analyze model bone structure
        const availableBones = new Set<string>();
        let prefix = '';

        scene.traverse((obj: any) => {
            if (obj.isBone) {
                availableBones.add(obj.name);
                // Detect if bones use a prefix (mixamorig:, etc.)
                if (obj.name.includes(':') && !prefix) {
                    prefix = obj.name.split(':')[0] + ':';
                }
            }
        });

        console.log(`🔧 Retargeting ${clip.name}:`, {
            modelBones: Array.from(availableBones).slice(0, 5),
            modelPrefix: prefix || 'none',
            trackCount: clip.tracks.length
        });

        // 2. Remap each track
        clip.tracks.forEach((track: any) => {
            const originalName = track.name;

            // Track names are formatted as "BoneName.property" (e.g., "Hips.position")
            const parts = track.name.split('.');
            const property = parts.pop(); // .position, .quaternion, .scale
            let boneName = parts.join('.'); // In case bone name itself has dots

            // Strip any existing prefix from the bone name
            if (boneName.includes(':')) {
                boneName = boneName.split(':').pop() || boneName;
            }

            // 3. Build the correct track name
            let targetBoneName = boneName;

            // If model uses a prefix, add it
            if (prefix) {
                targetBoneName = prefix + boneName;
            }

            // 4. Verify the bone exists and update track name
            if (availableBones.has(targetBoneName)) {
                track.name = targetBoneName + '.' + property;
            } else if (availableBones.has(boneName)) {
                // Fallback: try without prefix
                track.name = boneName + '.' + property;
            } else {
                console.warn(`❌ No bone match for "${boneName}" in model`);
            }
        });
    };

    // Apply retargeting to all clips
    useEffect(() => {
        if (!scene) return;

        // Small delay to ensure scene is fully loaded
        const timer = setTimeout(() => {
            console.log('🎬 Starting animation retargeting...');
            [idleAnim, talking0, talking1, talking2, laughing, terrified, crying, angry, dancing, singing].forEach(anim => {
                if (anim && anim[0]) retargetClip(anim[0]);
            });
            console.log('✅ Retargeting complete');
        }, 100);

        return () => clearTimeout(timer);
    }, [scene, idleAnim, talking0, talking1, talking2, laughing, terrified, crying, angry, dancing, singing]);

    const { actions } = useAnimations(
        [
            idleAnim[0],
            talking0[0],
            talking1[0],
            talking2[0],
            laughing[0],
            terrified[0],
            crying[0],
            angry[0],
            dancing[0],
            singing[0]
        ],
        group
    );

    const [lastAction, setLastAction] = useState<string>('Idle');

    useEffect(() => {
        let newAction = 'Idle';

        console.log('🎭 Animation Selection:', { isSpeaking, currentEmotion, specialAnimation });

        // PRIORITY 1: Special Animation Commands (dance, sing)
        if (specialAnimation) {
            if (specialAnimation === 'Singing.fbx') {
                newAction = 'Singing';
            } else if (specialAnimation === 'Rumba Dancing.fbx') {
                newAction = 'Dancing';
            }
        }
        // PRIORITY 2: Speech-based animations
        else if (isSpeaking) {
            // When speaking, prioritize emotion-specific animations (they include facial expressions)
            if (currentEmotion === 'angry') {
                newAction = 'Angry';
            } else if (currentEmotion === 'sad') {
                newAction = 'Crying';
            } else if (currentEmotion === 'laughing' || currentEmotion === 'happy') {
                newAction = 'Laughing';
            } else if (currentEmotion === 'fear' || currentEmotion === 'surprised') {
                newAction = 'Terrified';
            } else if (currentEmotion === 'dancing') {
                newAction = 'Dancing';
            } else if (currentEmotion === 'singing') {
                newAction = 'Singing';
            } else {
                // Neutral talking - use random talking animation
                const talkAnims = ['Talking0', 'Talking1', 'Talking2'];
                newAction = talkAnims[Math.floor(Math.random() * talkAnims.length)];
            }
        }
        // PRIORITY 3: Emotion-based idle states
        else {
            // When not speaking, show emotion state or return to idle
            if (currentEmotion === 'happy' || currentEmotion === 'laughing') {
                newAction = 'Laughing';
            } else if (currentEmotion === 'sad') {
                newAction = 'Crying';
            } else if (currentEmotion === 'angry') {
                newAction = 'Angry';
            } else if (currentEmotion === 'fear' || currentEmotion === 'surprised') {
                newAction = 'Terrified';
            } else if (currentEmotion === 'dancing') {
                newAction = 'Dancing';
            } else if (currentEmotion === 'singing') {
                newAction = 'Singing';
            } else {
                newAction = 'Idle';
            }
        }

        console.log(`🎬 Switching to animation: ${newAction}`);

        if (lastAction !== newAction && actions[lastAction] && actions[newAction]) {
            actions[lastAction]?.fadeOut(0.5);
            actions[newAction]?.reset().fadeIn(0.5).play();
            setLastAction(newAction);
        } else if (!actions[lastAction]?.isRunning() && actions[newAction]) {
            // Fallback if not running
            actions[newAction]?.play();
        }

    }, [isSpeaking, currentEmotion, actions, lastAction, specialAnimation]);

    // Initial play
    useEffect(() => {
        if (actions['Idle']) {
            actions['Idle'].play();
        }
    }, [actions]);

    return (
        <group ref={group} dispose={null} position={[0, -2, 0]} scale={1.8}>
            <primitive object={scene} />
        </group>
    );
};

useGLTF.preload('/models/64f1a714fe61576b46f27ca2.glb');
