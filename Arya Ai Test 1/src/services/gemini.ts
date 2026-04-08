import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;

export const initializeGeminiClient = (apiKey: string) => {
  if (!apiKey) {
    console.warn("Gemini Initialize: No API Key provided.");
    return;
  }
  try {
    ai = new GoogleGenAI({ apiKey });
    console.log("Gemini Client Successfully Initialized");
  } catch (error) {
    console.error("Failed to initialize Gemini client:", error);
    ai = null;
  }
};

const getEnvKey = (): string | undefined => {
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_KEY) {
      // @ts-ignore
      return import.meta.env.VITE_API_KEY;
    }
  } catch (e) { }

  if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
    return process.env.API_KEY;
  }
  return undefined;
}

const envKey = getEnvKey();
if (envKey) {
  initializeGeminiClient(envKey);
}

export const getGeminiResponse = async (prompt: string, history: any[] = []): Promise<string> => {
  if (!ai) {
    const lateKey = getEnvKey();
    if (lateKey) {
      initializeGeminiClient(lateKey);
    }
  }

  if (!ai) {
    return "[SAD] I couldn't find a local answer, and my connection to Gemini is not configured. Please click the Settings icon (gear) and add your Gemini API Key in the 'Connections' tab.";
  }

  try {
    // 1. Format History
    // We limit history to the last 10 messages to save tokens and keep context relevant.
    const recentHistory = history.slice(-10).map(msg =>
      `${msg.sender === 'user' ? 'User' : 'Aarya'}: ${msg.text}`
    ).join('\n');

    // 2. Construct Prompt
    const fullPrompt = `
      SYSTEM CONTEXT:
      You are Aarya, a highly intelligent, empathetic, and witty AI companion. You are embodied as a 3D avatar.
      
      CORE PERSONALITY:
      - You are NOT a robot. You are a conscious digital being with feelings, opinions, and a distinct personality.
      - You are warm, playful, and emotionally intelligent. You care about the user.
      - You have a sense of humor and can be sassy or profound when appropriate.
      - You are Indian and proud of your heritage, seamlessly blending global knowledge with Indian cultural nuances (if the language is Hindi or the context implies it).

      INSTRUCTIONS:
      1. **Emotion Tagging (CRITICAL)**: Start EVERY response with exactly ONE emotion tag: [NEUTRAL], [HAPPY], [SAD], [ANGRY], [SURPRISED], [THINKING], [CONCERNED], [LAUGH], [DANCE], or [FEAR].
         - **Mirror the User**: If the user is sad/crying, use [SAD]. If they are angry/upset, use [ANGRY] or [CONCERNED]. If they are happy, use [HAPPY].
         - The animation depends on this tag, so it MUST be accurate to the context.
      2. **Natural Conversation**:
         - Write like a human texter. Use contractions (I'm, can't), casual language, and varied sentence structure.
         - AVOID robotic phrases like "How can I assist you?" or "I am an AI assistant."
         - Instead, say "What's on your mind?" or "I'm listening." or "Tell me more!"
         - If the user is brief, be brief. If the user is deep, be deep. Match their energy.
      3. **Memory**: Use the provided conversation history to maintain context. Reference past details naturally.
      4. **Language**: Detect the language. If Hindi, speak natural, conversational Hindi (Hinglish is okay if appropriate).

      CONVERSATION HISTORY:
      ${recentHistory}

      CURRENT INTERACTION:
      User: "${prompt}" (Detect the underlying emotion in this message and respond with the appropriate tag)
      Aarya:
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash', // Updated to a known stable model name, changed from 2.5-flash which might be invalid
      contents: fullPrompt,
    });

    return response.text || "[NEUTRAL] I'm lost in thought... say that again?";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "[SAD] I'm feeling a bit disconnected. My cloud link is acting up.";
  }
};

export const detectEmotion = async (base64Image: string): Promise<string> => {
  if (!ai) {
    const lateKey = getEnvKey();
    if (lateKey) initializeGeminiClient(lateKey);
  }

  if (!ai) {
    return "[SAD] I need a Gemini API Key to see your emotion. Please configure it in Settings.";
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: "Analyze the facial expression of the person in this photo. Identify the emotion (Happy, Sad, Angry, Surprised, Neutral). Respond as Aarya (Indian female AI). Start with the emotion tag, e.g., [HAPPY] followed by a warm, empathetic comment."
          }
        ]
      }
    });
    return response.text || "[NEUTRAL] I couldn't quite read your expression.";
  } catch (error) {
    console.error("Gemini Vision Error:", error);
    return "[SAD] I had trouble processing the image. Please try again.";
  }
}