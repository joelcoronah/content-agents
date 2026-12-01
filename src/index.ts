import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";

if (!apiKey) {
  throw new Error("Falta GEMINI_API_KEY en el archivo .env");
}

const ai = new GoogleGenAI({ apiKey });

async function conReintentos<T>(
  fn: () => Promise<T>,
  intentos = 4,
): Promise<T> {
  for (let i = 0; i < intentos; i++) {
    try {
      return await fn();
    } catch (err: any) {
      const reintentable = err?.status === 503 || err?.status === 429;
      if (!reintentable || i === intentos - 1) throw err;
      const espera = 1000 * 2 ** i; // 1s, 2s, 4s...
      console.warn(`Error ${err.status}, reintentando en ${espera / 1000}s...`);
      await new Promise((r) => setTimeout(r, espera));
    }
  }
  throw new Error("Sin intentos");
}

const modelos = [
  model,
  ...(process.env.GEMINI_FALLBACK_MODELS?.split(",").map((m) => m.trim()) ??
    []),
];
async function generar(tema: string) {
  let ultimoError: unknown;
  for (const m of modelos) {
    try {
      console.log(`Probando con ${m}...`);
      return await conReintentos(
        () =>
          ai.models.generateContent({
            model: m,
            contents: `Escribe un post corto para LinkedIn sobre: ${tema}`,
            config: {
              systemInstruction:
                "Eres un redactor experto en tecnología. Escribes en español, tono cercano, máximo 120 palabras.",
              temperature: 0.7,
            },
          }),
        2, // menos reintentos por modelo, para pasar rápido al siguiente
      );
    } catch (err) {
      ultimoError = err;
      console.warn(`${m} no respondió, paso al siguiente.`);
    }
  }
  throw ultimoError;
}
async function main() {
  const tema = process.argv[2] ?? "agentes de IA";
  const response = await generar(tema);
  console.log(response.text);
  console.log("\nTokens usados:", response.usageMetadata);
}

main().catch((err) => {
  console.error("Falló la llamada:", err?.message ?? err);
  process.exit(1);
});
