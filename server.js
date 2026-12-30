// server.ts
import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

// api/translate.ts
import { GoogleGenAI } from "@google/genai";
var MAX_TRANSLATE_LEN = 320;
var ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } }
});
var TRANSLATE_SCHEMA = {
  type: "object",
  properties: {
    translation: {
      type: "string",
      description: "Hasil terjemahan natural dalam bahasa target."
    },
    detectedDirection: {
      type: "string",
      enum: ["id-es", "es-id"],
      description: "Arah terjemahan yang dipakai."
    },
    pronunciationTip: {
      type: "string",
      description: "Cara baca sederhana versi ejaan Indonesia untuk hasil/frasa Spanyol."
    },
    grammarNote: {
      type: "string",
      description: "Catatan grammar singkat ramah pemula Indonesia (gender el/la, ser/estar, konjugasi, atau sopan/kasual)."
    },
    breakdown: {
      type: "array",
      description: "Rincian arti per kata atau frasa utama dalam bahasa Spanyol.",
      items: {
        type: "object",
        properties: {
          word: { type: "string", description: "Kata atau frasa Spanyol." },
          meaning: { type: "string", description: "Arti dalam bahasa Indonesia." },
          role: { type: "string", description: "Peran singkat, misal kata kerja, sapaan, artikel, kata sifat." }
        },
        required: ["word", "meaning", "role"]
      }
    }
  },
  required: ["translation", "detectedDirection", "pronunciationTip", "grammarNote", "breakdown"]
};
async function handleTranslatePayload(body) {
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      json: {
        error: "Layanan terjemahan belum memiliki kunci API di server. Cek pengaturan GEMINI_API_KEY di server."
      }
    };
  }
  const rawText = typeof body?.text === "string" ? body.text.trim() : "";
  if (!rawText) {
    return { status: 400, json: { error: "Masukkan teks yang ingin diterjemahkan." } };
  }
  if (rawText.length > MAX_TRANSLATE_LEN) {
    return {
      status: 400,
      json: { error: `Teks terlalu panjang. Maksimal ${MAX_TRANSLATE_LEN} karakter.` }
    };
  }
  const direction = body?.direction === "es-id" ? "es-id" : "id-es";
  const register = body?.register === "usted" ? "usted" : "tu";
  const registerDesc = register === "usted" ? "gaya SOPAN / formal (usted)" : "gaya KASUAL / santai sehari-hari (t\xFA)";
  const dirDesc = direction === "id-es" ? `Terjemahkan dari Bahasa Indonesia ke Bahasa Spanyol menggunakan ${registerDesc}.` : "Terjemahkan dari Bahasa Spanyol ke Bahasa Indonesia yang natural dan mudah dipahami.";
  const systemInstruction = `Kamu adalah guru bahasa Spanyol ramah untuk pemula Indonesia di aplikasi HansEs.
Tugasmu:
1. ${dirDesc}
2. Sertakan panduan cara baca Spanyol sederhana berbasis ejaan Indonesia (contoh: "\xBFC\xF3mo est\xE1s?" -> "KO-mo es-TAS", \xF1 -> ny, ll -> y, j -> kh, h bisu).
3. Berikan catatan grammar sangat ringkas (1\u20132 kalimat saja) yang relevan bagi pemula Indonesia.
4. Pecah kata/frasa Spanyol penting ke dalam daftar breakdown (maksimal 8 item).
5. Gunakan bahasa Indonesia yang santai, jelas, dan akurat. Jangan gunakan markdown di dalam nilai JSON.`;
  try {
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: rawText,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "minimal" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: TRANSLATE_SCHEMA
      },
      store: false
    });
    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      return { status: 502, json: { error: "Respons terjemahan kosong. Coba lagi sebentar ya." } };
    }
    const parsed = JSON.parse(jsonText);
    return {
      status: 200,
      json: {
        translation: String(parsed.translation ?? ""),
        detectedDirection: parsed.detectedDirection === "es-id" ? "es-id" : "id-es",
        register,
        pronunciationTip: String(parsed.pronunciationTip ?? ""),
        grammarNote: String(parsed.grammarNote ?? ""),
        breakdown: Array.isArray(parsed.breakdown) ? parsed.breakdown.slice(0, 10).map((item) => ({
          word: String(item?.word ?? ""),
          meaning: String(item?.meaning ?? ""),
          role: String(item?.role ?? "")
        })) : []
      }
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[api/translate] error:", message);
    if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
      return {
        status: 429,
        json: { error: "Kuota terjemahan sementara penuh. Coba lagi dalam beberapa saat." }
      };
    }
    return {
      status: 502,
      json: { error: "Gagal menghubungi layanan terjemahan. Coba lagi sebentar ya." }
    };
  }
}

// api/tts.ts
import { GoogleGenAI as GoogleGenAI2 } from "@google/genai";
var MAX_TTS_LEN = 180;
var audioAi = new GoogleGenAI2({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build"
    }
  }
});
async function handleTtsPayload(body) {
  if (!process.env.GEMINI_API_KEY) {
    return { status: 500, error: "Kunci API audio server belum tersedia." };
  }
  const rawText = typeof body?.text === "string" ? body.text.trim() : "";
  if (!rawText) {
    return { status: 400, error: "Teks audio tidak boleh kosong." };
  }
  if (rawText.length > MAX_TTS_LEN) {
    return { status: 400, error: `Teks audio maksimal ${MAX_TTS_LEN} karakter.` };
  }
  const lang = body?.lang === "es-MX" ? "es-MX" : "es-ES";
  const voice = lang === "es-MX" ? "Puck" : "Kore";
  try {
    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text: rawText,
          annotations: [
            {
              type: "speech_metadata",
              style: "Clear, natural, learner-friendly Spanish pronunciation"
            }
          ]
        }
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: lang,
            voice
          }
        ]
      },
      store: false
    });
    const audio = interaction.output_audio;
    if (!audio?.data) {
      return { status: 502, error: "Audio tidak tersedia dari server." };
    }
    const wavBuffer = Buffer.from(audio.data, "base64");
    return {
      status: 200,
      audioBuffer: wavBuffer,
      contentType: audio.mime_type || "audio/wav"
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[api/tts] error:", message);
    return {
      status: 502,
      error: "Gagal membuat audio pelafalan dari server."
    };
  }
}

// server.ts
var __dirname = path.dirname(fileURLToPath(import.meta.url));
var PORT = Number(process.env.PORT) || 3e3;
var isProd = process.env.NODE_ENV === "production";
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));
  app.post("/api/translate", async (req, res) => {
    const out = await handleTranslatePayload(req.body || {});
    res.status(out.status).json(out.json);
  });
  app.post("/api/tts", async (req, res) => {
    const out = await handleTtsPayload(req.body || {});
    if (out.status !== 200 || !out.audioBuffer) {
      res.status(out.status).json({ error: out.error || "Audio error." });
      return;
    }
    res.setHeader("Content-Type", out.contentType || "audio/wav");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.status(200).send(out.audioBuffer);
  });
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`HansEs server listening on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start HansEs server:", err);
  process.exit(1);
});
