import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_DIR = path.join(__dirname, 'db');
const DB_FILE = path.join(DB_DIR, 'kaizen-db.json');
const PORT = Number(process.env.PORT || 3001);

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

function readDatabase() {
  try {
    if (!fs.existsSync(DB_FILE)) return null;
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('[Kaizen.io API] Błąd odczytu bazy danych:', err);
    return null;
  }
}

function writeDatabase(data) {
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

function parseBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Przekroczono maksymalny rozmiar żądania (25 MB).'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 200, { ok: true });
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  // 1. Healthcheck
  if (req.method === 'GET' && url.pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      engine: 'Kaizen.io Node.js REST API',
      dbPath: DB_FILE,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // 2. Pobranie pełnego stanu bazy (audyty, kalendarz cykliczny, dashboardy, szablony)
  if (req.method === 'GET' && url.pathname === '/api/state') {
    const state = readDatabase();
    sendJson(res, 200, { ok: true, state });
    return;
  }

  // 3. Zapis pełnego stanu bazy
  if (req.method === 'PUT' && url.pathname === '/api/state') {
    try {
      const body = await parseBody(req);
      if (!body || !body.state) {
        sendJson(res, 400, { ok: false, error: 'Brak obiektu state w żądaniu.' });
        return;
      }
      writeDatabase(body.state);
      sendJson(res, 200, {
        ok: true,
        savedAt: new Date().toISOString(),
        auditsCount: Array.isArray(body.state.audits) ? body.state.audits.length : 0,
        schedulesCount: Array.isArray(body.state.schedules) ? body.state.schedules.length : 0,
      });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        error: err instanceof Error ? err.message : 'Błąd zapisu bazy danych.',
      });
    }
    return;
  }

  // 4. Aktualizacja pojedynczego audytu (edycja z poziomu Dashboardu)
  if (req.method === 'PUT' && url.pathname.startsWith('/api/audits/')) {
    try {
      const auditId = decodeURIComponent(url.pathname.replace('/api/audits/', ''));
      const patch = await parseBody(req);
      const db = readDatabase();
      if (!db || !Array.isArray(db.audits)) {
        sendJson(res, 404, { ok: false, error: 'Baza danych jest pusta.' });
        return;
      }
      db.audits = db.audits.map((a) => (a.id === auditId ? { ...a, ...patch } : a));
      writeDatabase(db);
      sendJson(res, 200, { ok: true });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        error: err instanceof Error ? err.message : 'Błąd aktualizacji audytu.',
      });
    }
    return;
  }

  // 5. Reset bazy danych
  if (req.method === 'DELETE' && url.pathname === '/api/reset') {
    try {
      if (fs.existsSync(DB_FILE)) {
        fs.unlinkSync(DB_FILE);
      }
      sendJson(res, 200, { ok: true });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        error: err instanceof Error ? err.message : 'Błąd resetowania bazy.',
      });
    }
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Nie znaleziono endpointu API.' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Kaizen.io Backend API] Serwer uruchomiony na http://localhost:${PORT}/api/health`);
  console.log(`[Kaizen.io Backend API] Plik bazy danych: ${DB_FILE}`);
});
