import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;

/**
 * Initializes the Gemini client with a specific API Key.
 * This can be called from the UI when the user saves their settings.
 */
export const initializeGeminiClient = (apiKey: string) => {
  if (!apiKey) {
    console.warn("Gemini Initialize: No API Key provided.");
    console.error("❌ initializeGeminiClient called with empty key!");
    return;
  }
  try {
    console.log("✅ Initializing Gemini Client with key length:", apiKey.length);
    // Correct usage for @google/genai SDK
    ai = new GoogleGenAI({ apiKey });
    console.log("Gemini Client Successfully Initialized");
  } catch (error) {
    console.error("❌ Failed to initialize Gemini Client:", error);
    ai = null;
  }
};

/**
 * specific helper to check if we have a key (env or dynamic)
 */
const getEnvKey = (): string | undefined => {
  // Check Vite's import.meta.env (Standard Local Dev)
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      // @ts-ignore
      if (import.meta.env.VITE_API_KEY) return import.meta.env.VITE_API_KEY;
      // @ts-ignore
      if (import.meta.env.VITE_GEMINI_API_KEY) return import.meta.env.VITE_GEMINI_API_KEY;
    }
  } catch (e) { }

  // Check process.env (Backup for other environments)
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.API_KEY) return process.env.API_KEY;
    if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  }
  return undefined;
}

// Try to auto-init from env on load
const envKey = getEnvKey();
if (envKey) {
  initializeGeminiClient(envKey);
}

export const getGeminiResponse = async (prompt: string, modelName: string = 'Aarya', systemPrompt?: string): Promise<string> => {
  if (!ai) {
    console.warn("⚠️ Gemini client not initialized. Attempting late binding...");
    // If ai is null, check if we can late-bind from env one last time
    const lateKey = getEnvKey();
    if (lateKey) {
      console.log("✅ Found late key in env, initializing...");
      initializeGeminiClient(lateKey);
    } else {
      console.error("❌ No API key found in env or state.");
    }
  }

  if (!ai) {
    return "I couldn't find a local answer, and my connection to Gemini is not configured. Please click the Settings icon (gear) and add your Gemini API Key in the 'Connections' tab.";
  }

  // Capitalize first letter just in case
  const name = modelName.charAt(0).toUpperCase() + modelName.slice(1);

  // Use provided system prompt OR fallback to a generic one
  const instructions = systemPrompt || `You are a virtual AI companion named ${name}. 
    If asked "What is your name?" or "Who are you?", answer "I'm ${name}".
    If the user says "Hello" or "Hi", start your response with "I'm ${name}".
    You are providing a fallback response because the specific knowledge base did not have an exact match.
    Be concise, friendly, and helpful.`;

  try {
    console.log(`🚀 Sending request to Gemini (${modelName})...`);

    // Correct usage for @google/genai
    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ],
      config: {
        systemInstruction: {
          parts: [{ text: instructions }]
        },
        maxOutputTokens: 200,
        temperature: 0.7,
      }
    });

    const text = response.text;
    console.log("✅ Gemini response received:", text?.substring(0, 50) + "...");
    return text || "I'm having trouble thinking of a response right now.";

  } catch (error: any) {
    console.error("❌ Gemini API Error Details:", error);
    if (error.message?.includes('API key')) {
      return "It seems my API key is invalid or expired. Please check your settings.";
    }
    return "I'm having trouble connecting to my cloud brain right now. Please check your internet connection or API Key.";
  }
};

export const detectEmotion = async (base64Image: string): Promise<string> => {
  if (!ai) {
    const lateKey = getEnvKey();
    if (lateKey) initializeGeminiClient(lateKey);
  }

  if (!ai) {
    return "I need a Gemini API Key to see your emotion. Please configure it in Settings.";
  }

  try {
    const cleanBase64 = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image;

    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash-latest',
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: cleanBase64
              }
            },
            {
              text: "Look at the facial expression in this image. Briefly identify the emotion (e.g., happy, stressed, confused) and offer a short, empathetic sentence. Do not describe the physical features (like hair or glasses), just focus on the mood. Keep it under 20 words."
            }
          ]
        }
      ]
    });
    return response.text || "I couldn't quite read your expression.";
  } catch (error) {
    console.error("Gemini Vision Error:", error);
    return "I had trouble processing the image. Please try again.";
  }
}

// Import Groq service
import { getGroqResponse } from './groq';

/**
 * Unified AI Response function
 * Tries Groq first (generous free tier), falls back to Gemini if needed
 */
export const getAIResponse = async (
  prompt: string,
  modelName: string = 'Aarya',
  systemPrompt?: string,
  language: string = 'en'
): Promise<string> => {
  // Language instruction mapping
  const languageInstructions = {
    'en': 'Respond in English.',
    'hi': 'हिन्दी में जवाब दें। (Respond in Hindi using Devanagari script)',
    'ml': 'മലയാളത്തിൽ മറുപടി നൽകുക। (Respond in Malayalam using Malayalam script)'
  };

  console.log('🌐 DEBUG: Language parameter =', language);
  const languageInstruction = languageInstructions[language as keyof typeof languageInstructions] || languageInstructions['en'];
  console.log('📝 DEBUG: Language instruction =', languageInstruction);

  // Use provided system prompt OR fallback to a generic one
  const name = modelName.charAt(0).toUpperCase() + modelName.slice(1);
  const instructions = systemPrompt
    ? `${systemPrompt}\n\nIMPORTANT: ${languageInstruction}`
    : `You are a virtual AI companion named ${name}. 
    If asked "What is your name?" or "Who are you?", answer "I'm ${name}".
    If the user says "Hello" or "Hi", start your response with "I'm ${name}".
    You are providing a fallback response because the specific knowledge base did not have an exact match.
    Be concise, friendly, and helpful.
    
    IMPORTANT: ${languageInstruction}`;

  try {
    // Try Groq first (better free tier limits)
    console.log(`🔄 Trying Groq first (Language: ${language})...`);
    const groqResponse = await getGroqResponse(prompt, instructions);
    console.log("✅ Using Groq response");
    return groqResponse;
  } catch (groqError: any) {
    console.warn("⚠️ Groq failed, falling back to Gemini:", groqError.message);

    // Fallback to Gemini
    try {
      console.log("🔄 Falling back to Gemini...");
      const geminiResponse = await getGeminiResponse(prompt, modelName, instructions);
      console.log("✅ Using Gemini response (fallback)");
      return geminiResponse;
    } catch (geminiError: any) {
      console.error("❌ Both Groq and Gemini failed");
      return "I'm having trouble connecting to my cloud brain right now. Please check your internet connection or API Keys.";
    }
  }
};