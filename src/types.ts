export type PlatformId =
  | 'Instagram'
  | 'TikTok'
  | 'YouTube'
  | 'Telegram'
  | 'Twitter/X'
  | 'Facebook'
  | 'Spotify'
  | 'Twitch'
  | 'Other';

export type OrderStatus =
  | 'Pending'
  | 'In Progress'
  | 'Processing'
  | 'Completed'
  | 'Partial'
  | 'Canceled';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'BDT';

export type VipTier = 'Standard' | 'VIP' | 'Agency';

export type DepositMethod =
  | 'USDT (TRC-20)'
  | 'Credit / Debit Card'
  | 'PayPal'
  | 'Bank Transfer';

export type TicketCategory =
  | 'Order Issue'
  | 'Refill Request'
  | 'Payment / Funds'
  | 'API Support'
  | 'General';

export type TicketStatus = 'Open' | 'Answered' | 'Resolved';

export type DashboardTab =
  | 'new-order'
  | 'mass-order'
  | 'orders'
  | 'services'
  | 'add-funds'
  | 'api-docs'
  | 'tickets'
  | 'affiliates'
  | 'settings';

export interface SmmService {
  service: string;
  name: string;
  type: string;
  category: string;
  platform: PlatformId;
  rate: number;
  min: number;
  max: number;
  refill: boolean;
  cancel: boolean;
  averageTime: string;
  speed: string;
  guarantee: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  balance: number;
  totalSpent: number;
  totalOrders: number;
  vipTier: VipTier;
  vipDiscountPct: number;
  currency: CurrencyCode;
  resellerApiKey: string;
  referralCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface SmmOrder {
  id: string;
  ownerId: string;
  orderNumber: string;
  providerOrderId: string;
  platform: PlatformId;
  category: string;
  serviceId: string;
  serviceName: string;
  link: string;
  quantity: number;
  charge: number;
  startCount: number;
  remains: number;
  status: OrderStatus;
  refillAvailable: boolean;
  source: 'live' | 'simulated';
  createdAt: string;
  updatedAt: string;
}

export interface DepositRecord {
  id: string;
  ownerId: string;
  amount: number;
  bonusAmount: number;
  method: DepositMethod;
  reference: string;
  status: 'Completed' | 'Pending';
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ownerId: string;
  subject: string;
  category: TicketCategory;
  orderRef: string;
  message: string;
  status: TicketStatus;
  replyCount: number;
  lastReply: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProviderStatusInfo {
  providerUrl: string;
  liveConfigured: boolean;
  liveConnected: boolean;
  providerBalance: string | null;
  providerCurrency: string | null;
}
