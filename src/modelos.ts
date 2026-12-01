import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  throw new Error("GEMINI_API_KEY is not set");
}
const ai = new GoogleGenAI({ apiKey });

async function main() {
  const pager = await ai.models.list();
  for await (const m of pager) {
    if (m.supportedActions?.includes("generateContent")) {
      console.log(m.name, "|", m.displayName);
    }
  }
}

main();
