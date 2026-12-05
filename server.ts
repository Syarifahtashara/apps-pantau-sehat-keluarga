import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Personalized Diet & Exercise AI Endpoint
app.post('/api/ai-advice', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'Konfigurasi GEMINI_API_KEY belum tersedia di server. Silakan periksa Settings > Secrets.',
      });
      return;
    }

    const { member, latestCheckup, recentTrendSummary, evaluations } = req.body ?? {};
    if (!member || !member.name || !member.gender || !member.age) {
      res.status(400).json({ error: 'Data profil anggota keluarga tidak lengkap.' });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const medicalHistoryList = Array.isArray(member.medicalHistory) && member.medicalHistory.length > 0
      ? member.medicalHistory.join(', ')
      : 'Tidak ada riwayat penyakit tercatat';

    const prompt = `
Berikan rekomendasi diet makanan dan olahraga yang aman, praktis, dan dipersonalisasi dalam Bahasa Indonesia untuk profil anggota keluarga berikut:

Profil Pasien/Anggota Keluarga:
- Nama: ${String(member.name).slice(0, 80)}
- Hubungan: ${String(member.relation || 'Anggota Keluarga').slice(0, 40)}
- Jenis Kelamin: ${String(member.gender)}
- Usia: ${Number(member.age)} tahun
- Tinggi Badan: ${Number(member.heightCm)} cm
- Riwayat Penyakit / Kondisi Khusus: ${medicalHistoryList}
- Catatan Tambahan: ${String(member.notes || '-').slice(0, 300)}

Data Pemeriksaan Terbaru (${latestCheckup?.checkDate || 'Belum ada data'}):
- Berat Badan: ${latestCheckup?.weightKg ? `${latestCheckup.weightKg} kg` : 'Tidak diukur'} (Status BMI: ${evaluations?.bmi?.label || '-'}, BMI: ${evaluations?.bmi?.value ?? '-'})
- Tekanan Darah: ${latestCheckup?.systolic && latestCheckup?.diastolic ? `${latestCheckup.systolic}/${latestCheckup.diastolic} mmHg` : 'Tidak diukur'} (${evaluations?.bloodPressure?.label || '-'})
- Detak Jantung (Heart Rate): ${latestCheckup?.heartRate ? `${latestCheckup.heartRate} bpm` : 'Tidak diukur'}
- Gula Darah (${latestCheckup?.bloodSugarMode || 'sewaktu'}): ${latestCheckup?.bloodSugar ? `${latestCheckup.bloodSugar} mg/dL` : 'Tidak diukur'} (${evaluations?.bloodSugar?.label || '-'})
- Kolesterol Total: ${latestCheckup?.cholesterol ? `${latestCheckup.cholesterol} mg/dL` : 'Tidak diukur'} (${evaluations?.cholesterol?.label || '-'})
- Asam Urat: ${latestCheckup?.uricAcid ? `${latestCheckup.uricAcid} mg/dL` : 'Tidak diukur'} (${evaluations?.uricAcid?.label || '-'})

Ringkasan Tren Terakhir:
${String(recentTrendSummary || 'Baru mulai pencatatan.')}

Instruksi Khusus:
1. Pertimbangkan secara menyeluruh interaksi antar kondisi (contoh: jika memiliki hipertensi + asam urat + menopause / masalah rahim / BB rendah / diabetes).
2. Gunakan nama bahan makanan Indonesia sehari-hari yang mudah ditemukan.
3. Olahraga harus disesuaikan dengan usia (${Number(member.age)} tahun), berat badan/BMI, dan tekanan darah/detak jantung (low-impact untuk lansia atau hipertensi tinggi).
4. Berikan ringkasan kondisi yang empatik, jelas, dan tetap mengingatkan konsultasi dokter untuk kondisi kritis/tinggi.
5. Buat setiap item dalam array ringkas dan jelas (maksimal 180 karakter per item).
`.trim();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah dokter gizi klinis dan spesialis kedokteran olahraga yang memberikan panduan praktis harian dalam Bahasa Indonesia yang santun, mudah dipahami oleh keluarga dan orang tua, serta berbasis bukti medis.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'Ringkasan analisis kondisi kesehatan saat ini dan prioritas utama (maks 1000 karakter).',
            },
            foodsToEat: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Daftar 6-8 makanan & minuman yang dianjurkan beserta alasan singkat.',
            },
            foodsToAvoid: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Daftar 6-8 makanan & minuman yang harus dibatasi atau dihindari.',
            },
            exercisePlan: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Daftar 4-6 jenis olahraga aman, durasi, dan frekuensi per minggu sesuai usia & kondisi.',
            },
            warnings: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Daftar 2-4 tanda bahaya atau hal yang perlu dikonsultasikan ke dokter.',
            },
          },
          required: ['summary', 'foodsToEat', 'foodsToAvoid', 'exercisePlan', 'warnings'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);

    const clampArray = (arr: unknown, maxItems: number) =>
      Array.isArray(arr)
        ? arr.slice(0, maxItems).map((item) => String(item).slice(0, 240))
        : [];

    res.json({
      summary: String(parsed.summary || 'Rekomendasi berhasil dibuat.').slice(0, 1450),
      foodsToEat: clampArray(parsed.foodsToEat, 15),
      foodsToAvoid: clampArray(parsed.foodsToAvoid, 15),
      exercisePlan: clampArray(parsed.exercisePlan, 12),
      warnings: clampArray(parsed.warnings, 8),
    });
  } catch (error) {
    console.error('Gemini API error:', error);
    const message = error instanceof Error ? error.message : 'Gagal menghubungi layanan AI.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
