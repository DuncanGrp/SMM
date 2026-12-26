import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATALOG_FALLBACK_SERVICES,
  calculateOrderPricing,
  computeVipTier,
  detectPlatform,
  formatCurrency,
  normalizeProviderStatus,
  parseMassOrderLines,
  sanitizeTargetLink,
  validateOrderInput,
} from './smmLogic';

test('detectPlatform maps service categories accurately', () => {
  assert.equal(detectPlatform('[HOT] Instagram - Followers', 'IG Followers'), 'Instagram');
  assert.equal(detectPlatform('TikTok - Viral Views', 'Fast Views'), 'TikTok');
  assert.equal(detectPlatform('YouTube Watch Time', '4000 hrs'), 'YouTube');
  assert.equal(detectPlatform('Telegram Members', 'Non-Drop'), 'Telegram');
  assert.equal(detectPlatform('Twitter/X Impressions', 'Tweet Reach'), 'Twitter/X');
  assert.equal(detectPlatform('Facebook Page Likes', 'Global'), 'Facebook');
  assert.equal(detectPlatform('Spotify Plays', 'Track'), 'Spotify');
  assert.equal(detectPlatform('Twitch Followers', 'Channel'), 'Twitch');
  assert.equal(detectPlatform('Custom Press Release', 'Misc'), 'Other');
});

test('calculateOrderPricing applies VIP discount accurately', () => {
  const result = calculateOrderPricing(0.85, 10000, 5);
  assert.equal(result.regularPrice, 8.5);
  assert.equal(result.discountAmount, 0.425);
  assert.equal(result.totalCharge, 8.075);

  const noDiscount = calculateOrderPricing(0.02, 50000, 0);
  assert.equal(noDiscount.regularPrice, 1);
  assert.equal(noDiscount.totalCharge, 1);
});

test('computeVipTier upgrades tiers at spending thresholds', () => {
  assert.deepEqual(computeVipTier(100), { vipTier: 'Standard', vipDiscountPct: 0 });
  assert.deepEqual(computeVipTier(500), { vipTier: 'VIP', vipDiscountPct: 5 });
  assert.deepEqual(computeVipTier(5000), { vipTier: 'Agency', vipDiscountPct: 10 });
});

test('sanitizeTargetLink blocks unsafe schemes and invalid inputs', () => {
  assert.equal(sanitizeTargetLink('https://instagram.com/alex_creatives').valid, true);
  assert.equal(sanitizeTargetLink('javascript:alert(1)').valid, false);
  assert.equal(sanitizeTargetLink('data:text/html,<script>').valid, false);
  assert.equal(sanitizeTargetLink('ab').valid, false);
});

test('validateOrderInput enforces min/max quantity, link, and balance', () => {
  const igService = CATALOG_FALLBACK_SERVICES[0];
  const ok = validateOrderInput(igService, 'https://instagram.com/alex_creatives', 10000, 50, 5);
  assert.equal(ok.valid, true);
  assert.equal(ok.charge, 8.075);

  const tooLow = validateOrderInput(igService, 'https://instagram.com/alex_creatives', 10, 50, 5);
  assert.equal(tooLow.valid, false);
  assert.match(tooLow.errors[0], /Minimum quantity/);

  const lowFunds = validateOrderInput(igService, 'https://instagram.com/alex_creatives', 10000, 2, 5);
  assert.equal(lowFunds.valid, false);
  assert.match(lowFunds.errors[0], /Insufficient balance/);
});

test('parseMassOrderLines parses valid and invalid lines', () => {
  const raw = [
    '482 | https://instagram.com/brand_one | 1000',
    '601 | https://tiktok.com/@creator/video/123 | 50000',
    '999999 | https://instagram.com/missing | 1000',
    'bad-line-without-pipes',
  ].join('\n');

  const parsed = parseMassOrderLines(raw, CATALOG_FALLBACK_SERVICES, 0);
  assert.equal(parsed.rows.length, 4);
  assert.equal(parsed.validCount, 2);
  assert.equal(parsed.invalidCount, 2);
  assert.equal(parsed.totalCharge, 1.85);
});

test('normalizeProviderStatus and formatCurrency behave consistently', () => {
  assert.equal(normalizeProviderStatus('In progress'), 'In Progress');
  assert.equal(normalizeProviderStatus('cancelled'), 'Canceled');
  assert.equal(normalizeProviderStatus('completed'), 'Completed');
  assert.equal(formatCurrency(1248.5, 'USD'), '$1,248.50');
});
