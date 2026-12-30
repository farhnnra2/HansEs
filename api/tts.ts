import { GoogleGenAI } from '@google/genai';

const MAX_TTS_LEN = 180;

// Audio TTS requires v1beta for gemini-3.8-flash-lite-tts
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface TtsReqBody {
  text?: unknown;
  lang?: unknown;
}

export async function handleTtsPayload(body: TtsReqBody): Promise<{
  status: number;
  audioBuffer?: Buffer;
  contentType?: string;
  error?: string;
}> {
  if (!process.env.GEMINI_API_KEY) {
    return { status: 500, error: 'Kunci API audio server belum tersedia.' };
  }

  const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!rawText) {
    return { status: 400, error: 'Teks audio tidak boleh kosong.' };
  }
  if (rawText.length > MAX_TTS_LEN) {
    return { status: 400, error: `Teks audio maksimal ${MAX_TTS_LEN} karakter.` };
  }

  const lang = body?.lang === 'es-MX' ? 'es-MX' : 'es-ES';
  const voice = lang === 'es-MX' ? 'Puck' : 'Kore';

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: rawText,
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Clear, natural, learner-friendly Spanish pronunciation',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: lang,
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return { status: 502, error: 'Audio tidak tersedia dari server.' };
    }

    const wavBuffer = Buffer.from(audio.data, 'base64');
    return {
      status: 200,
      audioBuffer: wavBuffer,
      contentType: audio.mime_type || 'audio/wav',
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[api/tts] error:', message);
    return {
      status: 502,
      error: 'Gagal membuat audio pelafalan dari server.',
    };
  }
}

// Vercel Serverless Function handler
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metode tidak didukung. Gunakan POST.' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ error: 'Format JSON tidak valid.' });
      return;
    }
  }

  const out = await handleTtsPayload(body || {});
  if (out.status !== 200 || !out.audioBuffer) {
    res.status(out.status).json({ error: out.error || 'Audio error.' });
    return;
  }

  res.setHeader('Content-Type', out.contentType || 'audio/wav');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.status(200).send(out.audioBuffer);
}
