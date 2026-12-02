const fs = require('node:fs/promises');
const path = require('node:path');

const AI_URL =
  process.env.AI_SERVICE_URL || 'http://127.0.0.1:8001';

const CLIP_URL =
  process.env.CLIP_SERVICE_URL || 'http://127.0.0.1:8002';

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

function checkScore(value, name) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 1
  ) {
    throw new Error(`${name} harus berada dalam rentang 0-1.`);
  }

  return value;
}

async function requestAI(url, options) {
  const timeout = Number(process.env.AI_TIMEOUT_MS) || 120000;

  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeout),
  });

  if (!response.ok) {
    throw new Error(`AI service gagal: HTTP ${response.status}`);
  }

  return response.json();
}

// NLP: membandingkan deskripsi laporan
async function similarityText(text1, text2) {
  const result = await requestAI(
    `${AI_URL}/api/nlp/similarity`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text1: text1 || '',
        text2: text2 || '',
      }),
    }
  );

  return checkScore(result.similarity, 'text_score');
}

// Membaca foto dari folder uploads backend
async function readPhoto(photoUrl) {
  if (
    typeof photoUrl !== 'string' ||
    !photoUrl.startsWith('/uploads/')
  ) {
    throw new Error('Path foto tidak valid.');
  }

  const filename = photoUrl.slice('/uploads/'.length);

  if (
    !filename ||
    filename === '.' ||
    filename === '..' ||
    filename.includes('/') ||
    filename.includes('\\')
  ) {
    throw new Error('Nama file foto tidak valid.');
  }

  const allowed = ['.jpg', '.jpeg', '.png', '.webp'];

  if (!allowed.includes(path.extname(filename).toLowerCase())) {
    throw new Error('Format foto tidak didukung.');
  }

  const filePath = path.join(UPLOADS_DIR, filename);
  const bytes = await fs.readFile(filePath);

  return { filename, bytes };
}

// CLIP: membandingkan foto laporan
async function similarityVisual(photo1, photo2) {
  const [image1, image2] = await Promise.all([
    readPhoto(photo1),
    readPhoto(photo2),
  ]);

  const form = new FormData();

  form.append(
    'image1',
    new Blob([image1.bytes]),
    image1.filename
  );

  form.append(
    'image2',
    new Blob([image2.bytes]),
    image2.filename
  );

  const result = await requestAI(
    `${CLIP_URL}/api/clip/similarity`,
    {
      method: 'POST',
      body: form,
    }
  );

  return checkScore(result.similarity, 'visual_score');
}

// Menggabungkan skor NLP dan CLIP
async function calculateConfidence(nlpScore, cvScore) {
  const payload = {
    nlp_score: checkScore(nlpScore, 'nlp_score'),
  };

  if (cvScore !== null && cvScore !== undefined) {
    payload.cv_score = checkScore(cvScore, 'cv_score');
  }

  const result = await requestAI(
    `${AI_URL}/api/match/confidence`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  return {
    confidence_score: checkScore(
      result.confidence_score,
      'confidence_score'
    ),
    method: result.method,
  };
}

module.exports = {
  similarityText,
  similarityVisual,
  calculateConfidence,
};