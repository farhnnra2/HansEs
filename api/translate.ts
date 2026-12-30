import { GoogleGenAI } from '@google/genai';

const MAX_TRANSLATE_LEN = 320;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const TRANSLATE_SCHEMA = {
  type: 'object',
  properties: {
    translation: {
      type: 'string',
      description: 'Hasil terjemahan natural dalam bahasa target.',
    },
    detectedDirection: {
      type: 'string',
      enum: ['id-es', 'es-id'],
      description: 'Arah terjemahan yang dipakai.',
    },
    pronunciationTip: {
      type: 'string',
      description: 'Cara baca sederhana versi ejaan Indonesia untuk hasil/frasa Spanyol.',
    },
    grammarNote: {
      type: 'string',
      description: 'Catatan grammar singkat ramah pemula Indonesia (gender el/la, ser/estar, konjugasi, atau sopan/kasual).',
    },
    breakdown: {
      type: 'array',
      description: 'Rincian arti per kata atau frasa utama dalam bahasa Spanyol.',
      items: {
        type: 'object',
        properties: {
          word: { type: 'string', description: 'Kata atau frasa Spanyol.' },
          meaning: { type: 'string', description: 'Arti dalam bahasa Indonesia.' },
          role: { type: 'string', description: 'Peran singkat, misal kata kerja, sapaan, artikel, kata sifat.' },
        },
        required: ['word', 'meaning', 'role'],
      },
    },
  },
  required: ['translation', 'detectedDirection', 'pronunciationTip', 'grammarNote', 'breakdown'],
};

interface TranslateReqBody {
  text?: unknown;
  direction?: unknown;
  register?: unknown;
}

export async function handleTranslatePayload(body: TranslateReqBody) {
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      json: {
        error: 'Layanan terjemahan belum memiliki kunci API di server. Cek pengaturan GEMINI_API_KEY di server.',
      },
    };
  }

  const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!rawText) {
    return { status: 400, json: { error: 'Masukkan teks yang ingin diterjemahkan.' } };
  }
  if (rawText.length > MAX_TRANSLATE_LEN) {
    return {
      status: 400,
      json: { error: `Teks terlalu panjang. Maksimal ${MAX_TRANSLATE_LEN} karakter.` },
    };
  }

  const direction = body?.direction === 'es-id' ? 'es-id' : 'id-es';
  const register = body?.register === 'usted' ? 'usted' : 'tu';

  const registerDesc =
    register === 'usted'
      ? 'gaya SOPAN / formal (usted)'
      : 'gaya KASUAL / santai sehari-hari (tú)';

  const dirDesc =
    direction === 'id-es'
      ? `Terjemahkan dari Bahasa Indonesia ke Bahasa Spanyol menggunakan ${registerDesc}.`
      : 'Terjemahkan dari Bahasa Spanyol ke Bahasa Indonesia yang natural dan mudah dipahami.';

  const systemInstruction = `Kamu adalah guru bahasa Spanyol ramah untuk pemula Indonesia di aplikasi HansEs.
Tugasmu:
1. ${dirDesc}
2. Sertakan panduan cara baca Spanyol sederhana berbasis ejaan Indonesia (contoh: "¿Cómo estás?" -> "KO-mo es-TAS", ñ -> ny, ll -> y, j -> kh, h bisu).
3. Berikan catatan grammar sangat ringkas (1–2 kalimat saja) yang relevan bagi pemula Indonesia.
4. Pecah kata/frasa Spanyol penting ke dalam daftar breakdown (maksimal 8 item).
5. Gunakan bahasa Indonesia yang santai, jelas, dan akurat. Jangan gunakan markdown di dalam nilai JSON.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: rawText,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: TRANSLATE_SCHEMA,
      },
      store: false,
    });

    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      return { status: 502, json: { error: 'Respons terjemahan kosong. Coba lagi sebentar ya.' } };
    }

    const parsed = JSON.parse(jsonText);
    return {
      status: 200,
      json: {
        translation: String(parsed.translation ?? ''),
        detectedDirection: parsed.detectedDirection === 'es-id' ? 'es-id' : 'id-es',
        register,
        pronunciationTip: String(parsed.pronunciationTip ?? ''),
        grammarNote: String(parsed.grammarNote ?? ''),
        breakdown: Array.isArray(parsed.breakdown)
          ? parsed.breakdown.slice(0, 10).map((item: Record<string, unknown>) => ({
              word: String(item?.word ?? ''),
              meaning: String(item?.meaning ?? ''),
              role: String(item?.role ?? ''),
            }))
          : [],
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[api/translate] error:', message);
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      return {
        status: 429,
        json: { error: 'Kuota terjemahan sementara penuh. Coba lagi dalam beberapa saat.' },
      };
    }
    return {
      status: 502,
      json: { error: 'Gagal menghubungi layanan terjemahan. Coba lagi sebentar ya.' },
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

  const out = await handleTranslatePayload(body || {});
  res.status(out.status).json(out.json);
}
