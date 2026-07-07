const Groq = require('groq-sdk');
const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');

let client = null;

function getGroqClient() {
  if (!env.groqApiKey) {
    throw new AppError(
      'GROQ_API_KEY is not configured on the server. Add it to backend/.env and restart.',
      500
    );
  }
  if (!client) {
    client = new Groq({ apiKey: env.groqApiKey });
  }
  return client;
}

module.exports = { getGroqClient };
