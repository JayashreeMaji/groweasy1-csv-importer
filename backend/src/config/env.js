require('dotenv').config();

function toInt(value, fallback) {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const env = {
  port: toInt(process.env.PORT, 8080),
  frontendOrigin: process.env.FRONTEND_ORIGIN || '*',

  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',

  aiBatchSize: toInt(process.env.AI_BATCH_SIZE, 20),
  aiMaxRetries: toInt(process.env.AI_MAX_RETRIES, 3),
  aiRetryBaseDelayMs: toInt(process.env.AI_RETRY_BASE_DELAY_MS, 800),

  maxUploadMb: toInt(process.env.MAX_UPLOAD_MB, 5),
};

if (!env.groqApiKey) {
  // Do not crash on boot (so /health still works without a key while setting up),
  // but every AI route will fail fast with a clear error until this is set.
  // eslint-disable-next-line no-console
  console.warn('[config] GROQ_API_KEY is not set. AI extraction endpoints will return 500 until it is configured in backend/.env');
}

module.exports = env;
