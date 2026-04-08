import Groq from "groq-sdk";

let groqClient: Groq | null = null;

// API Usage Tracking
export interface ApiUsageStats {
    requestsLimit: number;
    requestsRemaining: number;
    tokensLimit: number;
    tokensRemaining: number;
    lastUpdated: number;
}

/**
 * Initializes the Groq client with API key
 */
export const initializeGroqClient = (apiKey: string) => {
    if (!apiKey) {
        console.warn("⚠️ Groq Initialize: No API Key provided.");
        return;
    }
    try {
        console.log("✅ Initializing Groq Client with key length:", apiKey.length);
        groqClient = new Groq({
            apiKey,
            dangerouslyAllowBrowser: true // Allow client-side usage
        });
        console.log("Groq Client Successfully Initialized");
    } catch (error) {
        console.error("❌ Failed to initialize Groq Client:", error);
        groqClient = null;
    }
};

/**
 * Get environment variable for Groq API key
 */
const getGroqEnvKey = (): string | undefined => {
    try {
        // @ts-ignore
        if (typeof import.meta !== 'undefined' && import.meta.env) {
            // @ts-ignore
            if (import.meta.env.VITE_GROQ_API_KEY) return import.meta.env.VITE_GROQ_API_KEY;
            // @ts-ignore
            if (import.meta.env.GROQ_API_KEY) return import.meta.env.GROQ_API_KEY;
        }
    } catch (e) { }

    if (typeof process !== 'undefined' && process.env) {
        if (process.env.GROQ_API_KEY) return process.env.GROQ_API_KEY;
        if (process.env.VITE_GROQ_API_KEY) return process.env.VITE_GROQ_API_KEY;
    }
    return undefined;
}

// Auto-initialize from environment
const envKey = getGroqEnvKey();
if (envKey) {
    initializeGroqClient(envKey);
}

/**
 * Get current API usage stats
 */
export const getApiUsageStats = (): ApiUsageStats | null => {
    try {
        const stored = localStorage.getItem('groq_api_usage');
        return stored ? JSON.parse(stored) : null;
    } catch {
        return null;
    }
};

/**
 * Store API usage stats
 */
const storeApiUsageStats = (stats: ApiUsageStats) => {
    try {
        localStorage.setItem('groq_api_usage', JSON.stringify(stats));
    } catch (e) {
        console.warn('Failed to store API usage stats:', e);
    }
};

/**
 * Get AI response from Groq using Llama 3.1 70B
 */
export const getGroqResponse = async (prompt: string, systemPrompt: string): Promise<string> => {
    if (!groqClient) {
        console.warn("⚠️ Groq client not initialized. Attempting late binding...");
        const lateKey = getGroqEnvKey();
        if (lateKey) {
            console.log("✅ Found late key in env, initializing Groq...");
            initializeGroqClient(lateKey);
        } else {
            throw new Error("Groq client not initialized");
        }
    }

    if (!groqClient) {
        throw new Error("Groq client still not initialized after retry");
    }

    try {
        console.log("🚀 Sending request to Groq (Llama 3.3 70B)...");

        const completion = await groqClient.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content: systemPrompt
                },
                {
                    role: "user",
                    content: prompt
                }
            ],
            model: "llama-3.3-70b-versatile",
            temperature: 0.7,
            max_tokens: 200,
            top_p: 1,
            stream: false
        });

        // Try to extract rate limit info from response (Note: Groq SDK may not expose headers directly)
        // We'll use default limits if headers aren't available
        const stats: ApiUsageStats = {
            requestsLimit: 14400, // Daily limit
            requestsRemaining: 14399, // Estimate (SDK doesn't expose headers easily)
            tokensLimit: 6000, // Per minute
            tokensRemaining: 5800, // Estimate
            lastUpdated: Date.now()
        };
        storeApiUsageStats(stats);

        const text = completion.choices[0]?.message?.content || "";
        console.log("✅ Groq response received:", text?.substring(0, 50) + "...");
        return text;

    } catch (error: any) {
        console.error("❌ Groq API Error Details:", error);
        throw error; // Re-throw so caller can handle fallback
    }
};
