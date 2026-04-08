import * as faceapi from 'face-api.js';

let modelsLoaded = false;

/**
 * Initialize face-api.js models
 * Models are loaded from CDN for browser compatibility
 */
export const initializeEmotionDetection = async (): Promise<void> => {
    if (modelsLoaded) return;

    try {
        console.log('🎭 Loading emotion detection models...');

        // Load models from CDN
        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
        ]);

        modelsLoaded = true;
        console.log('✅ Emotion detection models loaded successfully');
    } catch (error) {
        console.error('❌ Failed to load emotion detection models:', error);
        throw error;
    }
};

/**
 * Detect emotion from a base64 image
 * Returns a friendly message with detected emotion
 */
export const detectEmotion = async (base64Image: string): Promise<string> => {
    try {
        // Initialize models if not loaded
        if (!modelsLoaded) {
            await initializeEmotionDetection();
        }

        // Clean base64 string (remove data:image... prefix if present)
        const cleanBase64 = base64Image.includes(',')
            ? base64Image.split(',')[1]
            : base64Image;

        // Create an image element from base64
        const img = new Image();
        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = `data:image/jpeg;base64,${cleanBase64}`;
        });

        // Detect faces with expressions
        const detections = await faceapi
            .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
            .withFaceExpressions();

        if (!detections) {
            return "I couldn't detect your face clearly. Try adjusting the lighting or camera angle! 📸";
        }

        // Get the dominant emotion
        const expressions = detections.expressions;
        const dominantEmotion = Object.entries(expressions)
            .reduce((a, b) => (a[1] > b[1] ? a : b))[0];

        // Map emotions to friendly responses with emotion tags for animations
        const emotionResponses: Record<string, string> = {
            happy: "[LAUGH] 😊 You're looking happy! That smile is contagious!",
            sad: "[SAD] 😔 You seem a bit down. I'm here if you want to talk.",
            angry: "[ANGRY] 😠 You look upset. Take a deep breath—I'm listening.",
            surprised: "[SURPRISED] 😲 You look surprised! What's going on?",
            neutral: "😐 You're looking calm and composed right now.",
            fearful: "[FEAR] 😰 You seem worried. Is everything okay?",
            disgusted: "[ANGRY] 😒 Something bothering you? Want to talk about it?"
        };

        const response = emotionResponses[dominantEmotion] ||
            `I detected a ${dominantEmotion} expression.`;

        console.log('🎭 Detected emotion:', dominantEmotion, expressions);

        return response;

    } catch (error) {
        console.error('❌ Emotion detection error:', error);
        return "I had trouble analyzing your expression. Please try again! 🔄";
    }
};
