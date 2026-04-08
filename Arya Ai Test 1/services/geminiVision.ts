/**
 * Image Analysis using Hugging Face Inference API (FREE)
 * No API key required!
 */

const HF_MODEL = 'Salesforce/blip-image-captioning-large';
const HF_API_URL = `https://api-inference.huggingface.co/models/${HF_MODEL}`;

/**
 * Analyze an uploaded image using Hugging Face
 * Returns a conversational description
 */
export const analyzeImage = async (base64Image: string, userPrompt?: string): Promise<string> => {
    try {
        // Clean base64 string
        const cleanBase64 = base64Image.includes(',')
            ? base64Image.split(',')[1]
            : base64Image;

        // Convert base64 to blob
        const byteCharacters = atob(cleanBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'image/jpeg' });

        console.log('🖼️ Sending image to Hugging Face for analysis...');

        // Use CORS proxy to bypass browser restrictions
        const CORS_PROXY = 'https://corsproxy.io/?';
        const proxiedUrl = CORS_PROXY + encodeURIComponent(HF_API_URL);

        // Call Hugging Face API through proxy
        const response = await fetch(proxiedUrl, {
            method: 'POST',
            body: blob,
        });

        if (!response.ok) {
            // Model loading (common for free tier)
            if (response.status === 503) {
                return "The AI model is warming up! ⏳ Please try again in 10-15 seconds.";
            }
            throw new Error(`HF API error: ${response.status}`);
        }

        const result = await response.json();
        console.log('✅ HF Response:', result);

        // Extract caption
        let caption = '';
        if (Array.isArray(result) && result.length > 0) {
            caption = result[0].generated_text || result[0].caption_text || '';
        } else if (result.generated_text) {
            caption = result.generated_text;
        }

        if (!caption) {
            return "I can see the image, but I'm having trouble describing it. The AI model might still be loading - try again in a moment!";
        }

        // Make it conversational
        const conversational = `I can see ${caption}! What would you like to know about it?`;
        console.log('🖼️ Image analysis:', conversational);

        return conversational;

    } catch (error: any) {
        console.error('❌ Hugging Face Error:', error);

        if (error.message?.includes('Failed to fetch') || error.message?.includes('CORS')) {
            return "I'm connecting to the AI service... Please try uploading the image again! 🔄";
        }

        return "I had trouble analyzing that image. Try again in a moment! ⏳";
    }
};

// Dummy initialization function for compatibility
export const initializeGeminiVision = (apiKey: string) => {
    console.log('✅ Using Hugging Face (no API key needed)');
};
