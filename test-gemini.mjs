import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
try {
    const r = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL,
        contents: "Say hi in one word",
    });
    console.log("OK:", r.text);
} catch (e) {
    console.error("FAILED:", e.status, e.message);
}