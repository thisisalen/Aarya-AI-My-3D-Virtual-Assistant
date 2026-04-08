import React, { useEffect, useRef, useState } from 'react';
import { useAnimations, useFBX, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Group } from 'three';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';

interface AvatarProps {
    currentEmotion?: string;
    isSpeaking?: boolean;
    audioSrc?: string | null;
    lipSync?: any | null;
    onSpeechEnd?: () => void;
    modelUrl?: string;
    specialAnimation?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
    currentEmotion = 'neutral',
    isSpeaking = false,
    audioSrc,
    lipSync,
    onSpeechEnd,
    modelUrl = '/models/64f1a714fe61576b46f27ca2.glb'
}) => {
    const group = useRef<Group>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    // Load Model
    const { scene } = useGLTF(modelUrl);

    // Deep Clone the scene using SkeletonUtils to ensure SkinnedMesh binds to new bones
    const clone = React.useMemo(() => {
        return SkeletonUtils.clone(scene);
    }, [scene]);

    // FIX: Disable Frustum Culling & Change Hair Color
    useEffect(() => {
        clone.traverse((child: any) => {
            if (child.isMesh) {
                child.frustumCulled = false;

                // Change Hair & Eyebrow Color
                const name = child.name.toLowerCase();
                if (name.includes('hair') || name.includes('brow')) {
                    child.material.color = new THREE.Color(0x111111); // Almost Black
                }
            }
        });
    }, [clone]);

    // Load Animations (FBX)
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

    // FIX: Remove root motion from Singing animation (prevents model from "popping out")
    singing[0].tracks = singing[0].tracks.filter(track => {
        // Remove position tracks from Hips/root bone to keep model in place
        const isRootPosition = track.name.includes('Hips.position') ||
            track.name.includes('mixamorig:Hips.position') ||
            track.name.includes('mixamorigHips.position');
        return !isRootPosition;
    });

    // --- ANIMATION RETARGETING ---
    // Ensure animations match the current model's skeleton
    const clips = React.useMemo(() => {
        if (!clone) return [];

        const originalClips = [
            idleAnim[0], talking0[0], talking1[0], talking2[0],
            laughing[0], terrified[0], crying[0], angry[0], dancing[0], singing[0]
        ];

        // Clone so we don't mutate the global cache
        const clonedClips = originalClips.map((clip) => clip.clone());

        // 1. Build a Bone Map (Standard Name -> Actual Scene Name)
        const boneMap = new Map<string, string>();

        // List of standard Mixamo bone suffixes we expect to find
        const standardBones = [
            'Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
            'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
            'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
            'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase',
            'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'
        ];

        clone.traverse((obj) => {
            for (const bone of standardBones) {
                if (!boneMap.has(bone)) {
                    if (obj.name === bone || obj.name === `mixamorig:${bone}` || obj.name === `mixamorig${bone}`) {
                        boneMap.set(bone, obj.name);
                    }
                }
            }
        });


        // 2. Retarget tracks using the map
        clonedClips.forEach((clip) => {

            clip.tracks.forEach((track) => {
                // Parse existing track name: "mixamorig:Hips.position" -> base: "Hips"
                let trackBoneName = track.name.split('.')[0];
                const propertyName = track.name.split('.').slice(1).join('.');

                // Clean "mixamorig" prefix from the track name to get the key
                if (trackBoneName.startsWith('mixamorig:')) {
                    trackBoneName = trackBoneName.replace('mixamorig:', '');
                } else if (trackBoneName.startsWith('mixamorig')) {
                    trackBoneName = trackBoneName.replace('mixamorig', '');
                }

                // Look up in map
                const targetBoneName = boneMap.get(trackBoneName);

                if (targetBoneName) {
                    const oldName = track.name;
                    track.name = `${targetBoneName}.${propertyName}`;


                } else {

                }
            });
        });

        return clonedClips;
    }, [clone, idleAnim, talking0, talking1, talking2, laughing, terrified, crying, angry, dancing, singing]);

    const { actions } = useAnimations(clips, group);

    const [lastAction, setLastAction] = useState<string>('Idle');

    // DEBUG: Log available morph targets once per model
    useEffect(() => {
        let logged = false;
        clone.traverse((child: any) => {
            if (!logged && child.isMesh && child.morphTargetDictionary) {
                const morphTargets = Object.keys(child.morphTargetDictionary);
                console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
                console.log(`🎭 MODEL: ${modelUrl}`);
                console.log(`📊 Total Morph Targets Found: ${morphTargets.length}`);
                console.log('📋 Available Morph Targets:');
                morphTargets.forEach((name, index) => {
                    console.log(`  ${index + 1}. ${name}`);
                });
                console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
                logged = true;
            }
        });

        // If no morph targets found after traversing entire model
        setTimeout(() => {
            if (!logged) {
                console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
                console.log(`⚠️ MODEL: ${modelUrl}`);
                console.log('⚠️ No morph targets found in this model!');
                console.log('⚠️ Facial expressions will not work - only body animations.');
                console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
            }
        }, 100);
    }, [clone, modelUrl]);

    // ANIMATION CONTROL
    useEffect(() => {
        let newAction = 'Idle';

        // PRIORITY 1: Special Performance Animations (Override Everything)
        if (currentEmotion === 'singing') {
            newAction = 'Singing';
        } else if (currentEmotion === 'dancing') {
            newAction = 'Dancing';
        }
        // PRIORITY 2: Speaking (Only if no special animation)
        else if (isSpeaking) {
            // Randomize talking animation
            const talkAnims = ['Talking0', 'Talking1', 'Talking2'];
            newAction = talkAnims[Math.floor(Math.random() * talkAnims.length)];
        }
        // PRIORITY 3: Emotion-based Animations
        else if (currentEmotion === 'happy' || currentEmotion === 'laughing') {
            newAction = 'Laughing';
        } else if (currentEmotion === 'sad') {
            newAction = 'Crying';
        } else if (currentEmotion === 'angry') {
            newAction = 'Angry';
        } else if (currentEmotion === 'fear' || currentEmotion === 'terrified') {
            newAction = 'Terrified';
        } else {
            newAction = 'Idle';
        }

        if (lastAction !== newAction && actions[lastAction] && actions[newAction]) {
            console.log(`🎬 Animation: ${lastAction} → ${newAction} (Emotion: ${currentEmotion})`);
            actions[lastAction]?.fadeOut(0.5);
            actions[newAction]?.reset().fadeIn(0.5).play();
            setLastAction(newAction);
        } else if (!actions[lastAction]?.isRunning() && actions[newAction]) {
            // Fallback if not running
            actions[newAction]?.play();
        }

    }, [isSpeaking, currentEmotion, actions, lastAction]);

    // Initial play
    useEffect(() => {
        if (actions['Idle']) {
            actions['Idle'].play();
        }
    }, [actions]);

    // AUDIO PLAYBACK & LIP SYNC
    useEffect(() => {
        if (isSpeaking && audioSrc) {
            if (!audioRef.current) {
                audioRef.current = new Audio(audioSrc);
                audioRef.current.onended = () => {
                    if (onSpeechEnd) onSpeechEnd();
                };
            } else {
                audioRef.current.src = audioSrc;
            }
            audioRef.current.play().catch(e => console.error("Playback failed:", e));
        } else {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            }
        }
    }, [isSpeaking, audioSrc, onSpeechEnd]);

    // BLINKING LOGIC
    const [blink, setBlink] = useState(false);

    useEffect(() => {
        let timeout: any;
        const triggerBlink = () => {
            setBlink(true);
            setTimeout(() => setBlink(false), 200); // Close eyes for 200ms
            const nextBlink = Math.random() * 4000 + 2000; // Random 2-6s
            timeout = setTimeout(triggerBlink, nextBlink);
        };
        triggerBlink();
        return () => clearTimeout(timeout);
    }, []);

    // MORPH TARGET LOOP
    useFrame(({ clock }) => {
        let hasMouthOpen = false;

        // Apply Blinking & Emotions Globally
        clone.traverse((child: any) => {
            if (child.isMesh && child.morphTargetDictionary) {
                const dict = child.morphTargetDictionary;
                const influences = child.morphTargetInfluences;

                // 1. Blinking
                const blinkTarget = blink ? 1 : 0;
                if (dict['eyeBlinkLeft'] !== undefined) influences[dict['eyeBlinkLeft']] = THREE.MathUtils.lerp(influences[dict['eyeBlinkLeft']], blinkTarget, 0.2);
                if (dict['eyeBlinkRight'] !== undefined) influences[dict['eyeBlinkRight']] = THREE.MathUtils.lerp(influences[dict['eyeBlinkRight']], blinkTarget, 0.2);

                // 2. Facial Emotions
                // 2. Facial Emotions
                // Helper to lerp a morph if it exists
                const setMorph = (name: string, value: number) => {
                    if (dict[name] !== undefined) {
                        influences[dict[name]] = THREE.MathUtils.lerp(influences[dict[name]], value, 0.3); // Faster transition
                    }
                };

                // Helper to set multiple possible morph names (for compatibility across different models)
                const setAnyMorph = (names: string[], value: number) => {
                    names.forEach(name => {
                        if (dict[name] !== undefined) {
                            influences[dict[name]] = THREE.MathUtils.lerp(influences[dict[name]], value, 0.3);
                        }
                    });
                };

                // Default all emotion morphs to 0 first
                // Using a comprehensive list of potential morph names from ARKit and other standards
                const allMorphs = [
                    // ARKit
                    'mouthSmileLeft', 'mouthSmileRight', 'mouthFrownLeft', 'mouthFrownRight',
                    'browInnerUp', 'browDownLeft', 'browDownRight', 'browOuterUpLeft', 'browOuterUpRight',
                    'eyeSquintLeft', 'eyeSquintRight', 'eyeWideLeft', 'eyeWideRight',
                    'jawOpen', 'jawForward', 'mouthPucker', 'mouthFunnel',
                    'cheekSquintLeft', 'cheekSquintRight', 'mouthClose', 'mouthPress', 'mouthShrugLower', 'mouthShrugUpper',
                    'noseSneerLeft', 'noseSneerRight', 'mouthLowerDownLeft', 'mouthLowerDownRight',
                    'mouthLeft', 'mouthRight', 'eyeLookDownLeft', 'eyeLookDownRight', 'eyeLookUpLeft', 'eyeLookUpRight',
                    'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft', 'eyeLookOutRight', 'cheekPuff',
                    'mouthDimpleLeft', 'mouthDimpleRight', 'mouthStretchLeft', 'mouthStretchRight',
                    'mouthRollLower', 'mouthRollUpper', 'mouthPressLeft', 'mouthPressRight',
                    'mouthUpperUpLeft', 'mouthUpperUpRight', 'tongueOut',
                    // Standard / mixamo / RPM
                    'mouthSmile', 'mouthOpen', 'mouthFrown', 'browDown', 'browUp', 'eyeSquint', 'eyeWide'
                ];
                allMorphs.forEach(m => setMorph(m, 0));

                // Apply specific emotion targets with STRONGER expressions
                // We use setAnyMorph to try multiple naming variations
                if (currentEmotion === 'happy' || currentEmotion === 'laughing') {
                    // LAUGHING - Big smile with squinted eyes
                    setAnyMorph(['mouthSmileLeft', 'mouthSmileRight', 'mouthSmile'], 1.0);
                    setAnyMorph(['browInnerUp', 'browUp'], 0.4);
                    setAnyMorph(['browOuterUpLeft', 'browOuterUpRight'], 0.3);
                    setAnyMorph(['eyeSquintLeft', 'eyeSquintRight', 'eyeSquint'], 0.7);
                    setAnyMorph(['cheekSquintLeft', 'cheekSquintRight'], 0.8);
                    setAnyMorph(['mouthOpen', 'jawOpen'], 0.2); // Slight open mouth for laughing
                } else if (currentEmotion === 'sad') {
                    // CRYING - Deep frown with raised inner eyebrows
                    setAnyMorph(['mouthFrownLeft', 'mouthFrownRight', 'mouthFrown'], 1.0);
                    setAnyMorph(['browInnerUp', 'browUp'], 1.0);
                    setAnyMorph(['mouthClose', 'mouthPress'], 0.3);
                    setAnyMorph(['eyeSquintLeft', 'eyeSquintRight', 'eyeSquint'], 0.2);
                } else if (currentEmotion === 'angry') {
                    // ANGRY - Furrowed brows with tight mouth
                    setAnyMorph(['browDownLeft', 'browDownRight', 'browDown'], 1.0);
                    setAnyMorph(['mouthFrownLeft', 'mouthFrownRight', 'mouthFrown'], 0.6);
                    setAnyMorph(['eyeSquintLeft', 'eyeSquintRight', 'eyeSquint'], 0.9);
                    setAnyMorph(['mouthClose', 'mouthPress'], 0.5);
                    setAnyMorph(['jawForward'], 0.3);
                } else if (currentEmotion === 'surprised') {
                    // SURPRISED - Wide eyes and open mouth
                    setAnyMorph(['browInnerUp', 'browUp'], 1.0);
                    setAnyMorph(['browOuterUpLeft', 'browOuterUpRight'], 0.8);
                    setAnyMorph(['eyeWideLeft', 'eyeWideRight', 'eyeWide'], 1.0);
                    setAnyMorph(['jawOpen', 'mouthOpen'], 0.7);
                    setAnyMorph(['mouthFunnel'], 0.4);
                } else if (currentEmotion === 'fear' || currentEmotion === 'terrified') {
                    // TERRIFIED - Wide eyes with raised eyebrows and slight mouth open
                    setAnyMorph(['browInnerUp', 'browUp'], 1.0);
                    setAnyMorph(['browOuterUpLeft', 'browOuterUpRight'], 0.9);
                    setAnyMorph(['eyeWideLeft', 'eyeWideRight', 'eyeWide'], 0.95);
                    setAnyMorph(['jawOpen', 'mouthOpen'], 0.5);
                    setAnyMorph(['mouthPucker'], 0.2);
                } else if (currentEmotion === 'thinking') {
                    // THINKING - Slight frown with raised brow
                    setAnyMorph(['browInnerUp', 'browUp'], 0.5);
                    setAnyMorph(['browDownLeft', 'browDown'], 0.2);
                    setAnyMorph(['mouthFrownLeft', 'mouthFrown'], 0.3);
                    setAnyMorph(['mouthPucker'], 0.2);
                }
            }
        });

        // Fallback: Speaking but no LipSync data (Browser Voice)
        if (isSpeaking && !lipSync) {
            clone.traverse((child: any) => {
                if (child.isMesh && child.morphTargetDictionary) {
                    const dict = child.morphTargetDictionary;
                    const influences = child.morphTargetInfluences;

                    // Procedural Animation (Sine Wave)
                    const speed = 15;
                    const value = (Math.sin(clock.elapsedTime * speed) * 0.5 + 0.5) * 0.6; // Oscilate 0 to 0.6

                    if (dict['viseme_aa'] !== undefined) {
                        influences[dict['viseme_aa']] = THREE.MathUtils.lerp(influences[dict['viseme_aa']], value, 0.2);
                    } else if (dict['mouthOpen'] !== undefined) {
                        influences[dict['mouthOpen']] = THREE.MathUtils.lerp(influences[dict['mouthOpen']], value, 0.2);
                    }
                }
            });
            return;
        }

        if (!isSpeaking || !audioRef.current || !lipSync) return;

        const currentTime = audioRef.current.currentTime;
        const currentCue = lipSync.mouthCues.find((cue: any) => currentTime >= cue.start && currentTime <= cue.end);

        if (currentCue) {
            const value = currentCue.value; // A, B, C...

            // MAP RHUBARB TO VISEMES
            const mapping: any = {
                'A': { target: 'viseme_PP', weight: 1.0 },
                'B': { target: 'viseme_kk', weight: 0.8 },
                'C': { target: 'viseme_aa', weight: 0.5 },
                'D': { target: 'viseme_aa', weight: 1.0 },
                'E': { target: 'viseme_O', weight: 1.0 },
                'F': { target: 'viseme_U', weight: 1.0 },
                'G': { target: 'viseme_FF', weight: 1.0 },
                'H': { target: 'viseme_DD', weight: 1.0 },
                'X': { target: 'viseme_sil', weight: 1.0 },
            };

            const target = mapping[value];

            if (target) {
                clone.traverse((child: any) => {
                    if (child.isMesh && child.morphTargetDictionary) {
                        const dict = child.morphTargetDictionary;
                        const influences = child.morphTargetInfluences;

                        // Lerp towards target

                        // First reset others
                        ['viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U', 'viseme_PP', 'viseme_kk', 'viseme_DD', 'viseme_nn', 'viseme_FF', 'viseme_TH', 'viseme_SS', 'mouthOpen'].forEach(v => {
                            if (v !== target.target && dict[v] !== undefined) {
                                influences[dict[v]] = THREE.MathUtils.lerp(influences[dict[v]], 0, 0.2);
                            }
                        });

                        // Set active
                        if (dict[target.target] !== undefined) {
                            influences[dict[target.target]] = THREE.MathUtils.lerp(influences[dict[target.target]], target.weight, 0.2);
                        } else if (target.target === 'viseme_aa' && dict['mouthOpen'] !== undefined) {
                            // Fallback for mouthOpen
                            influences[dict['mouthOpen']] = THREE.MathUtils.lerp(influences[dict['mouthOpen']], target.weight, 0.2);
                        }
                    }
                });
            }
        }

    });

    return (
        <group ref={group} dispose={null} position={[0, -1.7, 0]} scale={1.1}>
            <primitive object={clone} />
        </group>
    );
};

useGLTF.preload('/models/Merlin.glb');
