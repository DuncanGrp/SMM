import express from 'express';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  CATALOG_FALLBACK_SERVICES,
  detectPlatform,
  normalizeProviderStatus,
  sanitizeTargetLink,
} from './src/utils/smmLogic.ts';
import type { SmmService } from './src/types.ts';

dotenv.config();

const PORT = 3000;
const DEFAULT_PROVIDER_URL = 'https://nsboostbd.com/api/v2';
const ALLOWED_PROVIDER_HOSTS = new Set(['nsboostbd.com', 'www.nsboostbd.com']);

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
}

function loadFirebaseWebConfig(): FirebaseAppletConfig {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;
    }
  } catch {
    // Ignore missing config during boot
  }
  return {};
}

function getSafeProviderUrl(): string {
  const configured = (process.env.SMM_API_URL || DEFAULT_PROVIDER_URL).trim();
  try {
    const parsed = new URL(configured);
    if (parsed.protocol !== 'https:') {
      return DEFAULT_PROVIDER_URL;
    }
    const hostname = parsed.hostname.toLowerCase();
    const isPrivate =
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname === '169.254.169.254' ||
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(hostname) ||
      hostname.endsWith('.internal') ||
      hostname.endsWith('.local');

    if (isPrivate) {
      return DEFAULT_PROVIDER_URL;
    }
    if (!ALLOWED_PROVIDER_HOSTS.has(hostname) && !process.env.SMM_API_URL) {
      return DEFAULT_PROVIDER_URL;
    }
    return parsed.toString();
  } catch {
    return DEFAULT_PROVIDER_URL;
  }
}

function getApiKey(): string {
  return (process.env.SMM_API_KEY || '').trim();
}

async function callSmmProvider(
  params: Record<string, string | number>
): Promise<{ ok: boolean; data: unknown; error?: string }> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { ok: false, data: null, error: 'SMM_API_KEY_NOT_CONFIGURED' };
  }

  const primaryUrl = getSafeProviderUrl();
  const candidateUrls = [primaryUrl];
  if (primaryUrl.endsWith('/api/v2')) {
    candidateUrls.push(primaryUrl.replace(/\/api\/v2$/, '/api'));
  } else if (primaryUrl.endsWith('/api')) {
    candidateUrls.push(`${primaryUrl}/v2`);
  }

  let lastError = 'Upstream provider request failed.';
  for (const targetUrl of candidateUrls) {
    try {
      const formBody = new URLSearchParams();
      formBody.set('key', apiKey);
      for (const [k, v] of Object.entries(params)) {
        formBody.set(k, String(v));
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: formBody.toString(),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const text = await response.text();
      if (!response.ok) {
        lastError = `Provider HTTP ${response.status}`;
        continue;
      }

      try {
        const parsed = JSON.parse(text) as unknown;
        if (parsed && typeof parsed === 'object' && 'error' in parsed && (parsed as { error?: string }).error) {
          lastError = String((parsed as { error: string }).error);
          return { ok: false, data: parsed, error: lastError };
        }
        return { ok: true, data: parsed };
      } catch {
        lastError = 'Provider returned non-JSON response';
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error calling SMM provider';
    }
  }

  return { ok: false, data: null, error: lastError };
}

interface VerifiedAuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseBearerToken(authHeader?: string): Promise<VerifiedAuthUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    return null;
  }
  const fbConfig = loadFirebaseWebConfig();
  if (!fbConfig.apiKey) {
    return null;
  }

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) {
      return null;
    }
    const payload = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = payload.users?.[0];
    if (!user?.localId) {
      return null;
    }
    return {
      uid: user.localId,
      email: user.email || '',
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

let cachedServices: { fetchedAt: number; live: boolean; services: SmmService[] } | null = null;
const SERVICES_TTL_MS = 5 * 60 * 1000;

function normalizeRawServices(rawList: unknown[]): SmmService[] {
  const normalized: SmmService[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const serviceId = String(rec.service ?? '').trim();
    const name = String(rec.name ?? '').trim();
    const category = String(rec.category ?? 'General').trim();
    const rate = Number(rec.rate);
    const min = Number(rec.min);
    const max = Number(rec.max);
    if (!serviceId || !name || !Number.isFinite(rate)) continue;

    normalized.push({
      service: serviceId,
      name: name.slice(0, 200),
      type: String(rec.type ?? 'Default').slice(0, 40),
      category: category.slice(0, 160),
      platform: detectPlatform(category, name),
      rate: Math.max(0.01, rate),
      min: Number.isFinite(min) && min > 0 ? Math.floor(min) : 10,
      max: Number.isFinite(max) && max > 0 ? Math.floor(max) : 100000,
      refill: Boolean(rec.refill),
      cancel: Boolean(rec.cancel),
      averageTime: String(rec.average_time ?? '0-15 min').slice(0, 40),
      speed: String(rec.speed ?? 'Fast Delivery').slice(0, 40),
      guarantee: rec.refill ? '30-Day Refill' : 'Standard',
    });
  }
  return normalized;
}

let inFlightCatalogPromise: Promise<{ live: boolean; services: SmmService[]; error?: string }> | null = null;

async function getServicesCatalog(
  forceRefresh = false
): Promise<{ live: boolean; services: SmmService[]; error?: string }> {
  if (!forceRefresh && cachedServices && Date.now() - cachedServices.fetchedAt < SERVICES_TTL_MS) {
    return { live: cachedServices.live, services: cachedServices.services };
  }

  if (!forceRefresh && inFlightCatalogPromise) {
    return inFlightCatalogPromise;
  }

  const promise = (async () => {
    const result = await callSmmProvider({ action: 'services' });
    if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
      const normalized = normalizeRawServices(result.data);
      if (normalized.length > 0) {
        cachedServices = { fetchedAt: Date.now(), live: true, services: normalized };
        return { live: true, services: normalized };
      }
    }

    return {
      live: false,
      services: CATALOG_FALLBACK_SERVICES,
      error: result.error,
    };
  })();

  inFlightCatalogPromise = promise;
  try {
    return await promise;
  } finally {
    if (inFlightCatalogPromise === promise) {
      inFlightCatalogPromise = null;
    }
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Pre-warm NSBoostBD catalog on server boot so first client load is instant
  void getServicesCatalog();

  app.get('/api/smm/health', async (_req, res) => {
    const catalog = await getServicesCatalog();
    res.json({
      providerUrl: getSafeProviderUrl(),
      liveConfigured: Boolean(getApiKey()),
      liveConnected: catalog.live,
      serviceCount: catalog.services.length,
    });
  });

  app.get('/api/smm/services', async (req, res) => {
    const forceRefresh = req.query.refresh === '1';
    const catalog = await getServicesCatalog(forceRefresh);
    res.json({
      live: catalog.live,
      providerUrl: getSafeProviderUrl(),
      services: catalog.services,
    });
  });

  app.get('/api/smm/balance', async (req, res) => {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const result = await callSmmProvider({ action: 'balance' });
    if (!result.ok || !result.data || typeof result.data !== 'object') {
      res.json({
        live: false,
        balance: null,
        currency: 'USD',
        message: result.error || 'Provider key not configured in server secrets.',
      });
      return;
    }

    const payload = result.data as { balance?: string | number; currency?: string };
    res.json({
      live: true,
      balance: payload.balance != null ? String(payload.balance) : null,
      currency: payload.currency || 'USD',
    });
  });

  app.post('/api/smm/order', async (req, res) => {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ error: 'Authentication required to submit orders.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const serviceId = String(body.service ?? '').trim();
    const rawLink = String(body.link ?? '').trim();
    const quantity = Number(body.quantity);

    if (!serviceId || !/^[a-zA-Z0-9_-]{1,32}$/.test(serviceId)) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }

    const linkCheck = sanitizeTargetLink(rawLink);
    if (!linkCheck.valid) {
      res.status(400).json({ error: linkCheck.error || 'Invalid target link.' });
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000000) {
      res.status(400).json({ error: 'Invalid quantity.' });
      return;
    }

    if (getApiKey()) {
      const catalog = await getServicesCatalog();
      if (catalog.live && !catalog.services.some((s) => s.service === serviceId)) {
        res.status(400).json({
          error: `Service ID #${serviceId} is not active on NSBoostBD. Please refresh and choose a live service from the dropdown.`,
        });
        return;
      }

      const providerResp = await callSmmProvider({
        action: 'add',
        service: serviceId,
        link: linkCheck.value,
        quantity,
      });

      if (providerResp.ok && providerResp.data && typeof providerResp.data === 'object') {
        const orderId = (providerResp.data as { order?: string | number }).order;
        if (orderId != null) {
          res.json({
            ok: true,
            providerOrderId: String(orderId),
            source: 'live',
          });
          return;
        }
      }

      res.status(502).json({
        error: providerResp.error || 'NSBoostBD rejected the order request.',
      });
      return;
    }

    const simulatedOrderId = String(843000 + Math.floor(Math.random() * 90000));
    res.json({
      ok: true,
      providerOrderId: simulatedOrderId,
      source: 'simulated',
    });
  });

  app.post('/api/smm/order-status', async (req, res) => {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const providerOrderId = String(body.order ?? '').trim();
    if (!providerOrderId || !/^[a-zA-Z0-9_-]{1,64}$/.test(providerOrderId)) {
      res.status(400).json({ error: 'Invalid provider order ID.' });
      return;
    }

    if (!getApiKey()) {
      res.json({
        ok: true,
        source: 'simulated',
        status: 'In Progress',
        startCount: 1200,
        remains: 0,
      });
      return;
    }

    const providerResp = await callSmmProvider({
      action: 'status',
      order: providerOrderId,
    });

    if (!providerResp.ok || !providerResp.data || typeof providerResp.data !== 'object') {
      res.status(502).json({ error: providerResp.error || 'Could not fetch order status.' });
      return;
    }

    const rec = providerResp.data as Record<string, unknown>;
    res.json({
      ok: true,
      source: 'live',
      status: normalizeProviderStatus(String(rec.status ?? 'Pending')),
      startCount: Number(rec.start_count ?? 0) || 0,
      remains: Number(rec.remains ?? 0) || 0,
    });
  });

  app.post('/api/smm/refill', async (req, res) => {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const providerOrderId = String(body.order ?? '').trim();
    if (!providerOrderId || !/^[a-zA-Z0-9_-]{1,64}$/.test(providerOrderId)) {
      res.status(400).json({ error: 'Invalid provider order ID.' });
      return;
    }

    if (!getApiKey()) {
      res.json({ ok: true, refillId: `RF-${Date.now().toString().slice(-6)}`, source: 'simulated' });
      return;
    }

    const providerResp = await callSmmProvider({
      action: 'refill',
      order: providerOrderId,
    });

    if (!providerResp.ok) {
      res.status(502).json({ error: providerResp.error || 'Refill request failed.' });
      return;
    }

    const rec = (providerResp.data || {}) as Record<string, unknown>;
    res.json({
      ok: true,
      refillId: String(rec.refill ?? 'requested'),
      source: 'live',
    });
  });

  app.post('/api/smm/cancel', async (req, res) => {
    const user = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const providerOrderId = String(body.order ?? '').trim();
    if (!providerOrderId || !/^[a-zA-Z0-9_-]{1,64}$/.test(providerOrderId)) {
      res.status(400).json({ error: 'Invalid provider order ID.' });
      return;
    }

    if (!getApiKey()) {
      res.json({ ok: true, source: 'simulated' });
      return;
    }

    const providerResp = await callSmmProvider({
      action: 'cancel',
      orders: providerOrderId,
    });

    if (!providerResp.ok) {
      res.status(502).json({ error: providerResp.error || 'Cancel request failed.' });
      return;
    }

    res.json({ ok: true, source: 'live' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nexus SMM server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
