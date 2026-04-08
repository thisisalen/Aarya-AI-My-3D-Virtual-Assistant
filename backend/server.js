import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const app = express();

// Allow requests from GitHub Pages and localhost
const allowedOrigins = [
    'http://localhost:5174',
    'http://localhost:5173',
    'http://localhost:3000',
    process.env.FRONTEND_URL, // Set this on Render to your GitHub Pages URL
].filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (mobile apps, Postman, etc.)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        callback(new Error('Not allowed by CORS'));
    }
}));

app.use(express.json());

const PORT = process.env.PORT || 3002;
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const VOICE_ID = process.env.VOICE_ID || '21m00Tcm4TlvDq8ikWAM'; // Default voice (Rachel)

// Health check endpoint
app.get('/', (req, res) => {
    res.json({ status: 'ok', message: 'Aarya AI Backend is running' });
});

// Text-to-Speech endpoint — returns audio only (no lip-sync)
app.post('/tts', async (req, res) => {
    const { text, voiceId } = req.body;

    if (!text) {
        return res.status(400).json({ error: 'Text is required' });
    }

    if (!ELEVENLABS_API_KEY) {
        console.error('Missing ELEVENLABS_API_KEY in environment');
        return res.status(500).json({ error: 'Server missing ElevenLabs API Key' });
    }

    try {
        console.log(`Generating audio for: "${text.substring(0, 40)}..."`);

        const response = await axios({
            method: 'post',
            url: `https://api.elevenlabs.io/v1/text-to-speech/${voiceId || VOICE_ID}`,
            data: {
                text: text,
                model_id: 'eleven_monolingual_v1',
                voice_settings: {
                    stability: 0.5,
                    similarity_boost: 0.75
                }
            },
            headers: {
                'Accept': 'audio/mpeg',
                'xi-api-key': ELEVENLABS_API_KEY,
                'Content-Type': 'application/json'
            },
            responseType: 'arraybuffer'
        });

        // Convert audio to base64 data URI
        const audioBase64 = Buffer.from(response.data).toString('base64');
        const audioDataUri = `data:audio/mp3;base64,${audioBase64}`;

        // Return audio with an empty lipSync so the frontend doesn't break
        res.json({
            audio: audioDataUri,
            lipSync: {
                metadata: { soundFile: '', duration: 0 },
                mouthCues: []
            }
        });

    } catch (error) {
        console.error('Error in /tts:', error.message);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Aarya AI Backend running on port ${PORT}`);
});
