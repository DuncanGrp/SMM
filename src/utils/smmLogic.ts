import type {
  CurrencyCode,
  OrderStatus,
  PlatformId,
  SmmService,
  VipTier,
} from '../types';

export const CURRENCY_RATES: Record<CurrencyCode, { symbol: string; rate: number }> = {
  USD: { symbol: '$', rate: 1 },
  EUR: { symbol: '€', rate: 0.92 },
  GBP: { symbol: '£', rate: 0.79 },
  BDT: { symbol: '৳', rate: 121.5 },
};

export function detectPlatform(category: string, name: string): PlatformId {
  const text = `${category} ${name}`.toLowerCase();
  if (text.includes('instagram') || text.includes(' ig ') || text.startsWith('ig ')) {
    return 'Instagram';
  }
  if (text.includes('tiktok') || text.includes('tik tok')) {
    return 'TikTok';
  }
  if (text.includes('youtube') || text.includes(' yt ')) {
    return 'YouTube';
  }
  if (text.includes('telegram') || text.includes(' tg ')) {
    return 'Telegram';
  }
  if (text.includes('twitter') || text.includes('tweet') || text.includes(' x ') || text.includes('twitter/x')) {
    return 'Twitter/X';
  }
  if (text.includes('facebook') || text.includes(' fb ')) {
    return 'Facebook';
  }
  if (text.includes('spotify')) {
    return 'Spotify';
  }
  if (text.includes('twitch')) {
    return 'Twitch';
  }
  return 'Other';
}

export function normalizeProviderStatus(rawStatus: string): OrderStatus {
  const s = (rawStatus || '').trim().toLowerCase();
  if (s === 'completed' || s === 'complete') return 'Completed';
  if (s === 'in progress' || s === 'inprogress') return 'In Progress';
  if (s === 'processing') return 'Processing';
  if (s === 'partial') return 'Partial';
  if (s === 'canceled' || s === 'cancelled' || s === 'refunded') return 'Canceled';
  return 'Pending';
}

export function computeVipTier(totalSpent: number): { vipTier: VipTier; vipDiscountPct: number } {
  if (totalSpent >= 5000) {
    return { vipTier: 'Agency', vipDiscountPct: 10 };
  }
  if (totalSpent >= 500) {
    return { vipTier: 'VIP', vipDiscountPct: 5 };
  }
  return { vipTier: 'Standard', vipDiscountPct: 0 };
}

export function calculateOrderPricing(
  ratePer1k: number,
  quantity: number,
  vipDiscountPct: number
): { regularPrice: number; discountAmount: number; totalCharge: number } {
  const safeRate = Number.isFinite(ratePer1k) && ratePer1k > 0 ? ratePer1k : 0;
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 0;
  const safePct = Number.isFinite(vipDiscountPct) && vipDiscountPct > 0 ? Math.min(25, vipDiscountPct) : 0;

  const regularRaw = (safeRate * safeQty) / 1000;
  const discountRaw = regularRaw * (safePct / 100);
  const totalRaw = Math.max(0, regularRaw - discountRaw);

  const regularPrice = Math.round(regularRaw * 10000) / 10000;
  const discountAmount = Math.round(discountRaw * 10000) / 10000;
  const totalCharge = Math.round(totalRaw * 10000) / 10000;

  return { regularPrice, discountAmount, totalCharge };
}

export function sanitizeTargetLink(raw: string): { valid: boolean; value: string; error?: string } {
  const trimmed = raw.trim();
  if (trimmed.length < 3) {
    return { valid: false, value: trimmed, error: 'Please enter a valid profile URL or username.' };
  }
  if (trimmed.length > 500) {
    return { valid: false, value: trimmed, error: 'Link must be 500 characters or fewer.' };
  }
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.includes('<') ||
    lower.includes('>')
  ) {
    return { valid: false, value: trimmed, error: 'Link contains unsupported characters or protocol.' };
  }
  return { valid: true, value: trimmed };
}

export function validateOrderInput(
  service: SmmService | undefined,
  rawLink: string,
  quantity: number,
  balance: number,
  vipDiscountPct: number
): { valid: boolean; errors: string[]; charge: number } {
  const errors: string[] = [];
  if (!service) {
    errors.push('Please select a service.');
    return { valid: false, errors, charge: 0 };
  }

  const linkCheck = sanitizeTargetLink(rawLink);
  if (!linkCheck.valid && linkCheck.error) {
    errors.push(linkCheck.error);
  }

  if (!Number.isFinite(quantity) || !Number.isInteger(quantity)) {
    errors.push('Quantity must be a whole number.');
  } else if (quantity < service.min) {
    errors.push(`Minimum quantity for this service is ${service.min.toLocaleString()}.`);
  } else if (quantity > service.max) {
    errors.push(`Maximum quantity for this service is ${service.max.toLocaleString()}.`);
  }

  const { totalCharge } = calculateOrderPricing(service.rate, quantity, vipDiscountPct);
  if (totalCharge > balance + 0.0001) {
    errors.push(`Insufficient balance ($${balance.toFixed(2)} available, $${totalCharge.toFixed(2)} required).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    charge: totalCharge,
  };
}

export interface ParsedMassOrderRow {
  lineNumber: number;
  raw: string;
  serviceId: string;
  service?: SmmService;
  link: string;
  quantity: number;
  charge: number;
  valid: boolean;
  error?: string;
}

export function parseMassOrderLines(
  rawText: string,
  services: SmmService[],
  vipDiscountPct: number
): { rows: ParsedMassOrderRow[]; totalCharge: number; validCount: number; invalidCount: number } {
  const serviceMap = new Map(services.map((s) => [String(s.service), s]));
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const rows: ParsedMassOrderRow[] = lines.map((line, index) => {
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length !== 3) {
      return {
        lineNumber: index + 1,
        raw: line,
        serviceId: parts[0] || '',
        link: parts[1] || '',
        quantity: 0,
        charge: 0,
        valid: false,
        error: 'Expected format: service_id | link | quantity',
      };
    }

    const [serviceId, link, qtyStr] = parts;
    const service = serviceMap.get(serviceId);
    const quantity = Number(qtyStr);

    if (!service) {
      return {
        lineNumber: index + 1,
        raw: line,
        serviceId,
        link,
        quantity: Number.isFinite(quantity) ? quantity : 0,
        charge: 0,
        valid: false,
        error: `Service ID #${serviceId} not found in catalog.`,
      };
    }

    const linkCheck = sanitizeTargetLink(link);
    if (!linkCheck.valid) {
      return {
        lineNumber: index + 1,
        raw: line,
        serviceId,
        service,
        link,
        quantity: Number.isFinite(quantity) ? quantity : 0,
        charge: 0,
        valid: false,
        error: linkCheck.error,
      };
    }

    if (!Number.isInteger(quantity) || quantity < service.min || quantity > service.max) {
      return {
        lineNumber: index + 1,
        raw: line,
        serviceId,
        service,
        link: linkCheck.value,
        quantity: Number.isFinite(quantity) ? quantity : 0,
        charge: 0,
        valid: false,
        error: `Quantity must be between ${service.min.toLocaleString()} and ${service.max.toLocaleString()}.`,
      };
    }

    const { totalCharge } = calculateOrderPricing(service.rate, quantity, vipDiscountPct);
    return {
      lineNumber: index + 1,
      raw: line,
      serviceId,
      service,
      link: linkCheck.value,
      quantity,
      charge: totalCharge,
      valid: true,
    };
  });

  const validRows = rows.filter((r) => r.valid);
  const totalCharge =
    Math.round(validRows.reduce((sum, r) => sum + r.charge, 0) * 10000) / 10000;

  return {
    rows,
    totalCharge,
    validCount: validRows.length,
    invalidCount: rows.length - validRows.length,
  };
}

export function formatCurrency(usdAmount: number, currency: CurrencyCode = 'USD'): string {
  const meta = CURRENCY_RATES[currency] || CURRENCY_RATES.USD;
  const converted = (Number.isFinite(usdAmount) ? usdAmount : 0) * meta.rate;
  const decimals = converted > 0 && converted < 0.01 ? 4 : 2;
  return `${meta.symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function generateAlphaNumToken(prefix: string, length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = prefix;
  for (let i = 0; i < length; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export const CATALOG_FALLBACK_SERVICES: SmmService[] = [
  {
    service: '482',
    name: 'Instagram Followers | High Quality | Max 100k | Speed 15k/day',
    type: 'Default',
    category: '[HOT] Instagram - Followers [High Retention · 30D Auto-Refill]',
    platform: 'Instagram',
    rate: 0.85,
    min: 50,
    max: 100000,
    refill: true,
    cancel: true,
    averageTime: '0-10 min',
    speed: '15,000/day',
    guarantee: '30-Day Auto-Refill',
  },
  {
    service: '485',
    name: 'Instagram Real Followers | Non-Drop VIP | Max 250k',
    type: 'Default',
    category: '[HOT] Instagram - Followers [High Retention · 30D Auto-Refill]',
    platform: 'Instagram',
    rate: 0.9,
    min: 100,
    max: 250000,
    refill: true,
    cancel: true,
    averageTime: '0-5 min',
    speed: '25,000/day',
    guarantee: '60-Day Refill',
  },
  {
    service: '512',
    name: 'Instagram Likes | Instant Start | Real Mix | Max 50k',
    type: 'Default',
    category: 'Instagram - Likes & Reels Engagement',
    platform: 'Instagram',
    rate: 0.24,
    min: 20,
    max: 50000,
    refill: true,
    cancel: false,
    averageTime: '0-3 min',
    speed: '30,000/day',
    guarantee: '30-Day Refill',
  },
  {
    service: '528',
    name: 'Instagram Reels Views | Ultra Fast | Organic Reach Boost',
    type: 'Default',
    category: 'Instagram - Likes & Reels Engagement',
    platform: 'Instagram',
    rate: 0.08,
    min: 100,
    max: 1000000,
    refill: false,
    cancel: false,
    averageTime: '0-5 min',
    speed: '100,000/day',
    guarantee: 'Lifetime No-Drop',
  },
  {
    service: '601',
    name: 'TikTok Views | Super Fast | Instant Delivery | Max 10M',
    type: 'Default',
    category: 'TikTok - Viral Views & Reach',
    platform: 'TikTok',
    rate: 0.02,
    min: 100,
    max: 10000000,
    refill: false,
    cancel: false,
    averageTime: '0-2 min',
    speed: '500,000/day',
    guarantee: 'No-Drop',
  },
  {
    service: '614',
    name: 'TikTok Followers | Real Global Profiles | 30D Refill',
    type: 'Default',
    category: 'TikTok - Followers & Likes',
    platform: 'TikTok',
    rate: 1.45,
    min: 50,
    max: 100000,
    refill: true,
    cancel: true,
    averageTime: '5-15 min',
    speed: '10,000/day',
    guarantee: '30-Day Auto-Refill',
  },
  {
    service: '622',
    name: 'TikTok Likes | Instant | High Retention',
    type: 'Default',
    category: 'TikTok - Followers & Likes',
    platform: 'TikTok',
    rate: 0.35,
    min: 50,
    max: 250000,
    refill: true,
    cancel: false,
    averageTime: '0-5 min',
    speed: '40,000/day',
    guarantee: '30-Day Refill',
  },
  {
    service: '704',
    name: 'YouTube Watch Time | 4,000 Hours Monetization Ready | Non-Drop',
    type: 'Default',
    category: 'YouTube - Watch Time & Monetization',
    platform: 'YouTube',
    rate: 12.5,
    min: 100,
    max: 10000,
    refill: true,
    cancel: false,
    averageTime: '1-6 hours',
    speed: '500 hrs/day',
    guarantee: '30-Day Refill',
  },
  {
    service: '719',
    name: 'YouTube High Retention Views | Native Discovery | Max 1M',
    type: 'Default',
    category: 'YouTube - Views & Subscribers',
    platform: 'YouTube',
    rate: 1.85,
    min: 100,
    max: 1000000,
    refill: true,
    cancel: true,
    averageTime: '10-30 min',
    speed: '20,000/day',
    guarantee: 'Lifetime Refill',
  },
  {
    service: '731',
    name: 'YouTube Real Subscribers | Slow Natural Drip | 30D Guarantee',
    type: 'Default',
    category: 'YouTube - Views & Subscribers',
    platform: 'YouTube',
    rate: 4.9,
    min: 50,
    max: 50000,
    refill: true,
    cancel: false,
    averageTime: '30-60 min',
    speed: '500/day',
    guarantee: '30-Day Refill',
  },
  {
    service: '805',
    name: 'Telegram Channel Members | Non-Drop Global | Max 100k',
    type: 'Default',
    category: 'Telegram - Channel & Group Growth',
    platform: 'Telegram',
    rate: 1.15,
    min: 100,
    max: 100000,
    refill: true,
    cancel: true,
    averageTime: '0-10 min',
    speed: '20,000/day',
    guarantee: '30-Day Auto-Refill',
  },
  {
    service: '818',
    name: 'Telegram Post Views | Last 5 Posts Auto-Boost',
    type: 'Default',
    category: 'Telegram - Channel & Group Growth',
    platform: 'Telegram',
    rate: 0.12,
    min: 100,
    max: 500000,
    refill: false,
    cancel: false,
    averageTime: '0-2 min',
    speed: '100,000/day',
    guarantee: 'No-Drop',
  },
  {
    service: '902',
    name: 'Twitter/X Followers | High Quality Profiles | 30D Refill',
    type: 'Default',
    category: 'Twitter/X - Followers & Impressions',
    platform: 'Twitter/X',
    rate: 2.1,
    min: 50,
    max: 50000,
    refill: true,
    cancel: true,
    averageTime: '10-20 min',
    speed: '5,000/day',
    guarantee: '30-Day Refill',
  },
  {
    service: '911',
    name: 'Twitter/X Post Impressions & Bookmarks | Instant',
    type: 'Default',
    category: 'Twitter/X - Followers & Impressions',
    platform: 'Twitter/X',
    rate: 0.18,
    min: 100,
    max: 1000000,
    refill: false,
    cancel: false,
    averageTime: '0-5 min',
    speed: '80,000/day',
    guarantee: 'No-Drop',
  },
  {
    service: '940',
    name: 'Facebook Page Followers + Likes | Global Real | 30D Refill',
    type: 'Default',
    category: 'Facebook - Page Growth & Video Views',
    platform: 'Facebook',
    rate: 1.35,
    min: 100,
    max: 200000,
    refill: true,
    cancel: true,
    averageTime: '5-15 min',
    speed: '15,000/day',
    guarantee: '30-Day Refill',
  },
  {
    service: '975',
    name: 'Spotify Track Plays | Premium Algorithmic Eligible',
    type: 'Default',
    category: 'Spotify - Streams & Monthly Listeners',
    platform: 'Spotify',
    rate: 1.6,
    min: 500,
    max: 500000,
    refill: true,
    cancel: false,
    averageTime: '1-12 hours',
    speed: '10,000/day',
    guarantee: 'Lifetime Refill',
  },
  {
    service: '988',
    name: 'Twitch Channel Followers | Fast Delivery | Max 50k',
    type: 'Default',
    category: 'Twitch - Channel Followers & Live Views',
    platform: 'Twitch',
    rate: 1.25,
    min: 50,
    max: 50000,
    refill: true,
    cancel: false,
    averageTime: '5-15 min',
    speed: '10,000/day',
    guarantee: '30-Day Refill',
  },
];
