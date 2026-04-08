/**
 * Google Cloud Text-to-Speech Voice Service
 * Each avatar model gets a unique, realistic female voice
 */

const GOOGLE_TTS_API = 'https://texttospeech.googleapis.com/v1/text:synthesize';

// Voice configuration for each model
const VOICE_CONFIG = {
    aarya: {
        languageCode: 'en-US',
        name: 'en-US-Neural2-F', // Warm, friendly female voice
        ssmlGender: 'FEMALE'
    },
    merlin: {
        languageCode: 'en-GB',
        name: 'en-GB-Neural2-A', // Professional British female voice
        ssmlGender: 'FEMALE'
    },
    diya: {
        languageCode: 'en-IN',
        name: 'en-IN-Neural2-A', // Soft Indian English female voice
        ssmlGender: 'FEMALE'
    }
};

/**
 * Get Google Cloud TTS API key from environment
 */
const getApiKey = (): string | undefined => {
    try {
        // @ts-ignore
        if (typeof import.meta !== 'undefined' && import.meta.env) {
            // @ts-ignore
            return import.meta.env.VITE_GOOGLE_TTS_API_KEY;
        }
    } catch (e) { }
    return undefined;
};

/**
 * Generate speech using Google Cloud TTS
 * @param text - Text to convert to speech
 * @param modelName - Avatar model name (aarya, merlin, diya)
 * @returns Audio URL
 */
export const generateGoogleTTS = async (text: string, modelName: string): Promise<string> => {
    const apiKey = getApiKey();

    if (!apiKey) {
        throw new Error('Google TTS API key not configured');
    }

    // Get voice config for the model
    const voiceConfig = VOICE_CONFIG[modelName.toLowerCase() as keyof typeof VOICE_CONFIG] || VOICE_CONFIG.aarya;

    try {
        console.log(`🎤 Generating ${modelName} voice with Google TTS...`);

        const response = await fetch(`${GOOGLE_TTS_API}?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                input: { text },
                voice: voiceConfig,
                audioConfig: {
                    audioEncoding: 'MP3',
                    speakingRate: 1.0,
                    pitch: 0.0,
                    volumeGainDb: 0.0,
                    effectsProfileId: ['headphone-class-device'] // Optimize for headphones
                }
            })
        });

        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Google TTS API error: ${response.status} - ${error}`);
        }

        const data = await response.json();

        if (!data.audioContent) {
            throw new Error('No audio content in response');
        }

        // Convert base64 audio to blob URL
        const audioBlob = base64ToBlob(data.audioContent, 'audio/mp3');
        const audioUrl = URL.createObjectURL(audioBlob);

        console.log('✅ Google TTS audio generated successfully');
        return audioUrl;

    } catch (error) {
        console.error('❌ Google TTS generation failed:', error);
        throw error;
    }
};

/**
 * Convert base64 string to Blob
 */
function base64ToBlob(base64: string, mimeType: string): Blob {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
}

/**
 * Get voice description for settings UI
 */
export const getVoiceDescription = (modelName: string): string => {
    const descriptions = {
        aarya: 'Warm American female voice',
        merlin: 'Professional British female voice',
        diya: 'Soft Indian English female voice'
    };
    return descriptions[modelName.toLowerCase() as keyof typeof descriptions] || descriptions.aarya;
};
