// INVICTUS AI backend — Cloudflare Worker (free tier) + Gemini.
// Secrets: GEMINI_API_KEY (Worker secret only, never in GitHub/app).
// Vars: FIREBASE_PROJECT_ID, GEMINI_MODEL (default gemini-3.5-flash-lite),
//       ALLOWED_ORIGINS (comma list), DAILY_LIMIT_PER_USER.
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_BODY_BYTES = 6 * 1024 * 1024;
const MAX_QUESTION = 4000;
const MAX_MATERIAL = 20000;
const MAX_FILE_B64 = 5 * 1024 * 1024;
const FILE_MIMES = ['image/png', 'image/jpeg', 'image/webp',
  'application/pdf'];
const TASK_PROMPTS = {
  'study-assistant': 'Answer the student doubt clearly, step by step.',
  'ask-anything': 'Answer clearly and simply.',
  'explain-topic': 'Explain the topic simply with an example.',
  'make-notes': 'Make clear study notes with headings and key points.',
  'solve-question': 'Solve step by step, showing working.',
  'summarise-chapter': 'Summarise the chapter briefly and clearly.',
  'create-quiz': 'Create a quiz with questions, options and answers.',
  'homework-help': 'Guide the student to the answer; do not just copy.',
  'exam-prep': 'Give important topics and a revision plan.',
  'written-evaluation': 'Evaluate the written answer; label it an estimate, not an official result.',
  'solve': 'Solve step by step, showing working.',
};
const ERR = {
  notConfigured: 'AI service is not configured yet.',
  offline: 'Please check your internet connection.',
  unavailable: 'AI is temporarily unavailable. Please try again.',
};
const rate = new Map(); // per-isolate; KV binding can replace later

export function corsHeaders(origin, env) {
  const allowed = String(env?.ALLOWED_ORIGINS ||
    'https://invictus222.github.io,http://localhost:8931,http://127.0.0.1:8931')
    .split(',').map((s) => s.trim());
  if (!origin || !allowed.includes(origin)) return null;
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
  };
}
export function checkRate(uid, limit, now = Date.now()) {
  const day = new Date(now).toISOString().slice(0, 10);
  const key = `${uid}:${day}`;
  const count = rate.get(key) || 0;
  if (count >= limit) return false;
  rate.set(key, count + 1);
  return true;
}
export function validatePayload(body) {
  if (!body || typeof body !== 'object') return 'Invalid request.';
  if (!TASK_PROMPTS[body.task]) return 'Unknown task.';
  if (String(body.question || '').length > MAX_QUESTION) {
    return 'Question is too long.';
  }
  if (String(body.material || '').length > MAX_MATERIAL) {
    return 'Material is too long.';
  }
  if (body.file) {
    if (!FILE_MIMES.includes(body.file.mimeType)) {
      return 'Only PDF or image files are supported.';
    }
    if (String(body.file.data || '').length > MAX_FILE_B64) {
      return 'File is too large (max about 3.5 MB).';
    }
  }
  return '';
}
export function buildGeminiRequest(body) {
  const edu = body.educationProfile || {};
  const system = [
    'You are INVICTUS Study, a friendly tutor.',
    TASK_PROMPTS[body.task],
    edu.boardName ? `Board: ${edu.boardName}.` : '',
    edu.grade ? `Class: ${edu.grade}.` : '',
    edu.stream ? `Stream: ${edu.stream}.` : '',
    Array.isArray(edu.subjects) && edu.subjects.length
      ? `Subjects: ${edu.subjects.map((s) => s.name || s).join(', ')}.` : '',
    'Match the student level. If curriculum information is unavailable, say so instead of guessing.',
  ].filter(Boolean).join(' ');
  const parts = [{ text: [
    body.subject ? `Subject: ${body.subject}` : '',
    body.chapter ? `Chapter: ${body.chapter}` : '',
    body.material ? `Material:\n${body.material}` : '',
    `Question: ${body.question || ''}`,
  ].filter(Boolean).join('\n\n') }];
  if (body.file?.data) {
    parts.push({ inlineData: {
      mimeType: body.file.mimeType, data: body.file.data } });
  }
  const history = Array.isArray(body.history)
    ? body.history.slice(-10).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.text || '').slice(0, 2000) }],
    })) : [];
  return {
    systemInstruction: { parts: [{ text: system }] },
    contents: [...history, { role: 'user', parts }],
  };
}
async function verifyFirebaseToken(token, projectId, fetchImpl) {
  if (!token || !projectId) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const decode = (s) => JSON.parse(atob(
    s.replace(/-/g, '+').replace(/_/g, '/')));
  let header; let payload;
  try { header = decode(parts[0]); payload = decode(parts[1]); }
  catch { return null; }
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp < now || payload.aud !== projectId ||
      payload.iss !== `https://securetoken.google.com/${projectId}` ||
      !payload.sub) return null;
  const jwksRes = await fetchImpl(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  if (!jwksRes.ok) return null;
  const jwks = await jwksRes.json();
  const jwk = (jwks.keys || []).find((k) => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const sig = Uint8Array.from(atob(
    parts[2].replace(/-/g, '+').replace(/_/g, '/')),
  (c) => c.charCodeAt(0));
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig,
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  return ok ? payload.sub : null;
}
function json(status, data, cors) {
  return new Response(JSON.stringify(data), {
    status, headers: { 'Content-Type': 'application/json', ...cors },
  });
}
export async function handleRequest(request, env, fetchImpl = fetch) {
  const cors = corsHeaders(request.headers.get('Origin'), env);
  if (!cors) return json(403, { error: ERR.unavailable }, {});
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }
  if (request.method !== 'POST') {
    return json(405, { error: ERR.unavailable }, cors);
  }
  if (!env?.GEMINI_API_KEY) {
    return json(503, { error: ERR.notConfigured }, cors);
  }
  const auth = request.headers.get('Authorization') || '';
  const uid = await verifyFirebaseToken(
    auth.replace(/^Bearer /, ''), env.FIREBASE_PROJECT_ID, fetchImpl);
  if (!uid) {
    return json(401, {
      error: 'Please sign in to use AI. Guest mode uses local tools only.',
    }, cors);
  }
  const limit = Number(env.DAILY_LIMIT_PER_USER || 100);
  if (!checkRate(uid, limit)) {
    return json(429, { error: ERR.unavailable }, cors);
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return json(413, { error: 'Request is too large.' }, cors);
  }
  let body;
  try { body = JSON.parse(text); } catch {
    return json(400, { error: 'Invalid request.' }, cors);
  }
  const invalid = validatePayload(body);
  if (invalid) return json(400, { error: invalid }, cors);
  const model = env.GEMINI_MODEL || DEFAULT_MODEL;
  const stream = body.stream === true;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:${stream ? 'streamGenerateContent?alt=sse' : 'generateContent'}`;
  let upstream;
  try {
    upstream = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY,
      },
      body: JSON.stringify(buildGeminiRequest(body)),
      signal: request.signal,
    });
  } catch {
    return json(502, { error: ERR.unavailable }, cors);
  }
  if (!upstream.ok) return json(502, { error: ERR.unavailable }, cors);
  if (stream) {
    return new Response(upstream.body, {
      headers: { 'Content-Type': 'text/event-stream', ...cors },
    });
  }
  const data = await upstream.json().catch(() => null);
  const answer = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || '').join('') || '';
  if (!answer) return json(502, { error: ERR.unavailable }, cors);
  return json(200, { answer, model }, cors);
}
export default {
  fetch: (request, env) => handleRequest(request, env),
};
