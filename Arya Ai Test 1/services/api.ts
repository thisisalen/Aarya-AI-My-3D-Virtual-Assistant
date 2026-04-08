
interface LipSyncData {
    metadata: {
        soundFile: string;
        duration: number;
    };
    mouthCues: Array<{
        start: number;
        end: number;
        value: string;
    }>;
}

interface TTSResponse {
    audio: string; // Base64 data URI
    lipSync: LipSyncData;
}

// Use VITE_BACKEND_URL env var in production (set to your Render URL)
// Falls back to localhost for local development
const BACKEND_URL = (import.meta as any).env?.VITE_BACKEND_URL || 'http://localhost:3002';

export const generateSpeech = async (text: string): Promise<TTSResponse> => {
    try {
        const response = await fetch(`${BACKEND_URL}/tts`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                text,
                voiceId: '21m00Tcm4TlvDq8ikWAM' // Rachel (American, Expressive)
            }),
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'TTS generation failed');
        }

        return await response.json();
    } catch (error) {
        console.error("TTS Error:", error);
        throw error;
    }
};
