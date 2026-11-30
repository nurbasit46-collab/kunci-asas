import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const LINKS_FILE = path.join(DATA_DIR, 'links.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');

const ALLOWED_GRADES = new Set(['7', '8', '9']);
const ALLOWED_SUBJECTS = new Set([
  'bahasa-indonesia',
  'pai',
  'matematika',
  'pend-pancasila',
  'bahasa-inggris',
  'ips',
  'ipa',
]);
const ALLOWED_THEMES = new Set(['emerald', 'forest', 'teal']);
const ALLOWED_HOSTS = new Set([
  'docs.google.com',
  'forms.gle',
  'drive.google.com',
]);

// Ephemeral in-memory fallback signing key if SESSION_SECRET is unset
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32);

function getSessionSecret(): Buffer {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  return EPHEMERAL_SESSION_SECRET;
}

interface StoredLink {
  id: string;
  subjectId: string;
  grade: string;
  formUrl: string;
  isOpen: boolean;
  note: string;
  updatedAt: string;
}

interface StoredStore {
  theme: string;
  links: Record<string, StoredLink>;
}

interface StoredAdminCredential {
  username: string;
  salt: string;
  hash: string;
  createdAt: string;
}

interface AuthenticatedRequest extends Request {
  adminUsername?: string;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore(): StoredStore {
  ensureDataDir();
  if (!fs.existsSync(LINKS_FILE)) {
    return { theme: 'emerald', links: {} };
  }
  try {
    const raw = fs.readFileSync(LINKS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredStore>;
    return {
      theme:
        typeof parsed.theme === 'string' && ALLOWED_THEMES.has(parsed.theme)
          ? parsed.theme
          : 'emerald',
      links:
        parsed.links && typeof parsed.links === 'object' ? parsed.links : {},
    };
  } catch {
    return { theme: 'emerald', links: {} };
  }
}

function writeStore(store: StoredStore): void {
  ensureDataDir();
  const tmpFile = `${LINKS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, LINKS_FILE);
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!password) return null;
  const username = process.env.ADMIN_USERNAME?.trim() || 'admin';
  return { username, password };
}

function readClaimedAdmin(): StoredAdminCredential | null {
  ensureDataDir();
  if (!fs.existsSync(ADMIN_FILE)) return null;
  try {
    const raw = fs.readFileSync(ADMIN_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
    if (
      typeof parsed.username === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
    ) {
      return parsed as StoredAdminCredential;
    }
    return null;
  } catch {
    return null;
  }
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyClaimedPassword(
  password: string,
  cred: StoredAdminCredential
): boolean {
  const computed = crypto.scryptSync(password, cred.salt, 64);
  const stored = Buffer.from(cred.hash, 'hex');
  if (computed.length !== stored.length) return false;
  return crypto.timingSafeEqual(computed, stored);
}

function signSessionToken(username: string): {
  token: string;
  expiresAt: number;
} {
  const expiresAt = Date.now() + 12 * 60 * 60 * 1000; // 12 hours
  const payload = Buffer.from(
    JSON.stringify({ sub: username, role: 'admin', exp: expiresAt })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifySessionToken(
  token: string
): { username: string; expiresAt: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest();
  const receivedSig = Buffer.from(sigB64, 'base64url');
  if (expectedSig.length !== receivedSig.length) return null;
  if (!crypto.timingSafeEqual(expectedSig, receivedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { sub?: string; role?: string; exp?: number };
    if (
      decoded.role !== 'admin' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.exp !== 'number' ||
      Date.now() > decoded.exp
    ) {
      return null;
    }
    return { username: decoded.sub, expiresAt: decoded.exp };
  } catch {
    return null;
  }
}

function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi admin diperlukan.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Sesi admin tidak valid atau sudah berakhir.' });
    return;
  }
  req.adminUsername = verified.username;
  next();
}

function validateLinkPayload(
  keyId: string,
  body: Record<string, unknown>
): { valid: true; link: StoredLink } | { valid: false; error: string } {
  const grade = typeof body.grade === 'string' ? body.grade.trim() : '';
  const subjectId =
    typeof body.subjectId === 'string' ? body.subjectId.trim() : '';

  if (!ALLOWED_GRADES.has(grade) || !ALLOWED_SUBJECTS.has(subjectId)) {
    return { valid: false, error: 'Jenjang kelas atau mata pelajaran tidak valid.' };
  }
  if (keyId !== `${grade}-${subjectId}`) {
    return { valid: false, error: 'ID tautan tidak cocok dengan kelas dan mapel.' };
  }

  let formUrl = typeof body.formUrl === 'string' ? body.formUrl.trim() : '';
  if (formUrl.startsWith('http://')) {
    formUrl = formUrl.replace('http://', 'https://');
  } else if (formUrl && !formUrl.startsWith('https://')) {
    formUrl = `https://${formUrl}`;
  }

  if (formUrl.length > 500) {
    return { valid: false, error: 'Tautan maksimal 500 karakter.' };
  }

  if (formUrl) {
    try {
      const parsed = new URL(formUrl);
      if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) {
        return {
          valid: false,
          error:
            'Gunakan tautan HTTPS resmi Google Form (docs.google.com/forms atau forms.gle) atau Google Drive.',
        };
      }
    } catch {
      return { valid: false, error: 'Format URL tidak valid.' };
    }
  }

  const isOpen = Boolean(body.isOpen);
  if (isOpen && !formUrl) {
    return {
      valid: false,
      error: 'Link Google Form wajib diisi sebelum status dibuka.',
    };
  }

  const note = typeof body.note === 'string' ? body.note.trim() : '';
  if (note.length > 160) {
    return { valid: false, error: 'Catatan maksimal 160 karakter.' };
  }

  const updatedAt = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  return {
    valid: true,
    link: {
      id: keyId,
      subjectId,
      grade,
      formUrl,
      isOpen,
      note,
      updatedAt,
    },
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Public read: students fetch current links & green theme
  app.get('/api/links', (_req: Request, res: Response) => {
    const store = readStore();
    res.json(store);
  });

  // Admin auth status (does not expose secrets)
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envCred = getEnvAdminCredentials();
    const claimed = readClaimedAdmin();
    res.json({
      configured: Boolean(envCred || claimed),
      mode: envCred ? 'env' : claimed ? 'claimed' : 'unconfigured',
    });
  });

  // First-run admin setup (only active when no env secret & no claimed admin exist)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (getEnvAdminCredentials() || readClaimedAdmin()) {
      res.status(409).json({
        error: 'Akun admin sudah dikonfigurasi. Silakan masuk menggunakan form login.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const username =
      typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (username.length < 3 || username.length > 40) {
      res
        .status(400)
        .json({ error: 'Username harus terdiri dari 3 hingga 40 karakter.' });
      return;
    }
    if (password.length < 6 || password.length > 100) {
      res
        .status(400)
        .json({ error: 'Password minimal 6 karakter.' });
      return;
    }

    ensureDataDir();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    const cred: StoredAdminCredential = {
      username,
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    fs.writeFileSync(ADMIN_FILE, JSON.stringify(cred, null, 2), {
      encoding: 'utf8',
      flag: 'wx',
    });

    const session = signSessionToken(username);
    res.status(201).json({
      token: session.token,
      username,
      expiresAt: session.expiresAt,
    });
  });

  // Admin login verification
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const username =
      typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }

    const envCred = getEnvAdminCredentials();
    if (envCred) {
      const okUser = constantTimeStringMatch(username, envCred.username);
      const okPass = constantTimeStringMatch(password, envCred.password);
      if (!okUser || !okPass) {
        res.status(401).json({ error: 'Username atau password admin salah.' });
        return;
      }
      const session = signSessionToken(envCred.username);
      res.json({
        token: session.token,
        username: envCred.username,
        expiresAt: session.expiresAt,
      });
      return;
    }

    const claimed = readClaimedAdmin();
    if (!claimed) {
      res.status(412).json({
        error: 'Akun admin belum diaktifkan. Silakan lakukan aktivasi pertama kali.',
      });
      return;
    }

    const okUser = constantTimeStringMatch(username, claimed.username);
    const okPass = verifyClaimedPassword(password, claimed);
    if (!okUser || !okPass) {
      res.status(401).json({ error: 'Username atau password admin salah.' });
      return;
    }

    const session = signSessionToken(claimed.username);
    res.json({
      token: session.token,
      username: claimed.username,
      expiresAt: session.expiresAt,
    });
  });

  app.get('/api/admin/me', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    res.json({ authenticated: true, username: req.adminUsername });
  });

  // Protected: update or create link
  app.put(
    '/api/links/:keyId',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const rawParam = req.params.keyId;
      const keyId = Array.isArray(rawParam) ? rawParam[0] : rawParam;
      const result = validateLinkPayload(
        keyId,
        (req.body || {}) as Record<string, unknown>
      );
      if (!result.valid) {
        res.status(400).json({ error: result.error });
        return;
      }

      const store = readStore();
      store.links[keyId] = result.link;
      writeStore(store);
      res.json(store);
    }
  );

  // Protected: delete/reset link
  app.delete(
    '/api/links/:keyId',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const rawParam = req.params.keyId;
      const keyId = Array.isArray(rawParam) ? rawParam[0] : rawParam;
      if (!/^[789]-[a-z-]+$/.test(keyId)) {
        res.status(400).json({ error: 'ID tautan tidak valid.' });
        return;
      }
      const store = readStore();
      delete store.links[keyId];
      writeStore(store);
      res.json(store);
    }
  );

  // Protected: update green theme variant
  app.put(
    '/api/theme',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const theme = typeof body.theme === 'string' ? body.theme.trim() : '';
      if (!ALLOWED_THEMES.has(theme)) {
        res.status(400).json({ error: 'Pilihan tema warna tidak valid.' });
        return;
      }
      const store = readStore();
      store.theme = theme;
      writeStore(store);
      res.json(store);
    }
  );

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr:
          process.env.DISABLE_HMR === 'true'
            ? false
            : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*all', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Portal ASAS SMPN 1 Sukowono running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
