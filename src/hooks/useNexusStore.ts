import { useCallback, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  applyAuthPersistence,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import type {
  CurrencyCode,
  DepositMethod,
  DepositRecord,
  ProviderStatusInfo,
  SmmOrder,
  SmmService,
  SupportTicket,
  TicketCategory,
  UserProfile,
} from '../types';
import {
  CATALOG_FALLBACK_SERVICES,
  ParsedMassOrderRow,
  calculateOrderPricing,
  computeVipTier,
  generateAlphaNumToken,
  validateOrderInput,
} from '../utils/smmLogic';

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

function createPreviewSeedData(): {
  profile: UserProfile;
  orders: SmmOrder[];
  deposits: DepositRecord[];
  tickets: SupportTicket[];
} {
  const now = new Date().toISOString();
  return {
    profile: {
      uid: 'preview_user',
      email: 'alex@nexuscreatives.io',
      displayName: 'Alex M.',
      balance: 1248.5,
      totalSpent: 4820.1,
      totalOrders: 2485,
      vipTier: 'VIP',
      vipDiscountPct: 5,
      currency: 'USD',
      resellerApiKey: 'nx_live_84k2m9p7q3x5v1r6t8w2y4z9',
      referralCode: 'NEXUSVIP25',
      createdAt: now,
      updatedAt: now,
    },
    orders: [
      {
        id: 'ord_842910',
        ownerId: 'preview_user',
        orderNumber: '842910',
        providerOrderId: '842910',
        platform: 'Instagram',
        category: 'Instagram - Likes & Reels Engagement',
        serviceId: '512',
        serviceName: 'Instagram Likes',
        link: 'https://instagram.com/p/C9xDemoPost1',
        quantity: 5000,
        charge: 1.14,
        startCount: 1420,
        remains: 0,
        status: 'Completed',
        refillAvailable: true,
        source: 'simulated',
        createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
        updatedAt: now,
      },
      {
        id: 'ord_842704',
        ownerId: 'preview_user',
        orderNumber: '842704',
        providerOrderId: '842704',
        platform: 'TikTok',
        category: 'TikTok - Viral Views & Reach',
        serviceId: '601',
        serviceName: 'TikTok Views',
        link: 'https://tiktok.com/@alex_creatives/video/7412980',
        quantity: 50000,
        charge: 0.95,
        startCount: 8420,
        remains: 11600,
        status: 'In Progress',
        refillAvailable: false,
        source: 'simulated',
        createdAt: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
        updatedAt: now,
      },
      {
        id: 'ord_841920',
        ownerId: 'preview_user',
        orderNumber: '841920',
        providerOrderId: '841920',
        platform: 'YouTube',
        category: 'YouTube - Watch Time & Monetization',
        serviceId: '704',
        serviceName: 'YouTube Watch Time',
        link: 'https://youtube.com/watch?v=nexusDemo841',
        quantity: 1000,
        charge: 11.88,
        startCount: 320,
        remains: 0,
        status: 'Completed',
        refillAvailable: true,
        source: 'simulated',
        createdAt: new Date(Date.now() - 1000 * 60 * 340).toISOString(),
        updatedAt: now,
      },
      {
        id: 'ord_841115',
        ownerId: 'preview_user',
        orderNumber: '841115',
        providerOrderId: '841115',
        platform: 'Telegram',
        category: 'Telegram - Channel & Group Growth',
        serviceId: '805',
        serviceName: 'Telegram Members',
        link: 'https://t.me/nexus_growth_hub',
        quantity: 2500,
        charge: 2.73,
        startCount: 1900,
        remains: 0,
        status: 'Completed',
        refillAvailable: true,
        source: 'simulated',
        createdAt: new Date(Date.now() - 1000 * 60 * 620).toISOString(),
        updatedAt: now,
      },
    ],
    deposits: [
      {
        id: 'dep_1001',
        ownerId: 'preview_user',
        amount: 500,
        bonusAmount: 50,
        method: 'USDT (TRC-20)',
        reference: 'TXN-USDT-88412A',
        status: 'Completed',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
      },
      {
        id: 'dep_1000',
        ownerId: 'preview_user',
        amount: 250,
        bonusAmount: 0,
        method: 'Credit / Debit Card',
        reference: 'CARD-4242-9910',
        status: 'Completed',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 9).toISOString(),
      },
    ],
    tickets: [],
  };
}

export function useNexusStore() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  });

  const [services, setServices] = useState<SmmService[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [providerStatus, setProviderStatus] = useState<ProviderStatusInfo>({
    providerUrl: 'https://nsboostbd.com/api/v2',
    liveConfigured: false,
    liveConnected: false,
    providerBalance: null,
    providerCurrency: 'USD',
  });

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<SmmOrder[]>([]);
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Load NSBoostBD services catalog from our backend proxy
  const loadCatalog = useCallback(async (forceRefresh = false) => {
    setServicesLoading(true);
    try {
      const servicesUrl = forceRefresh ? '/api/smm/services?refresh=1' : '/api/smm/services';
      const [servicesRes, healthRes] = await Promise.all([
        fetch(servicesUrl),
        fetch('/api/smm/health'),
      ]);

      if (servicesRes.ok) {
        const data = (await servicesRes.json()) as {
          live: boolean;
          providerUrl: string;
          services: SmmService[];
        };
        if (Array.isArray(data.services) && data.services.length > 0) {
          setServices(data.services);
        } else {
          setServices(CATALOG_FALLBACK_SERVICES);
        }
      } else {
        setServices(CATALOG_FALLBACK_SERVICES);
      }

      if (healthRes.ok) {
        const health = (await healthRes.json()) as {
          providerUrl: string;
          liveConfigured: boolean;
          liveConnected: boolean;
        };
        setProviderStatus((prev) => ({
          ...prev,
          providerUrl: health.providerUrl || prev.providerUrl,
          liveConfigured: Boolean(health.liveConfigured),
          liveConnected: Boolean(health.liveConnected),
        }));
      }
      if (forceRefresh) {
        showToast('success', 'Live NSBoostBD service catalog refreshed.');
      }
    } catch {
      setServices((prev) => (prev.length > 0 ? prev : CATALOG_FALLBACK_SERVICES));
    } finally {
      setServicesLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadCatalog(false);
  }, [loadCatalog]);

  // Auth state observer — keeps user signed in automatically via browserLocalPersistence
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        setIsPreviewMode(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Populate deterministic preview data if preview mode is active
  useEffect(() => {
    if (!isPreviewMode || firebaseUser) return;
    const seed = createPreviewSeedData();
    setProfile(seed.profile);
    setOrders(seed.orders);
    setDeposits(seed.deposits);
    setTickets(seed.tickets);
  }, [isPreviewMode, firebaseUser]);

  // Fetch live provider balance when user signs in
  useEffect(() => {
    if (!firebaseUser) return;
    let active = true;
    async function fetchProviderBalance() {
      try {
        const token = await firebaseUser!.getIdToken();
        const res = await fetch('/api/smm/balance', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!active || !res.ok) return;
        const data = (await res.json()) as {
          live: boolean;
          balance: string | null;
          currency: string;
        };
        setProviderStatus((prev) => ({
          ...prev,
          liveConnected: data.live || prev.liveConnected,
          providerBalance: data.balance,
          providerCurrency: data.currency || 'USD',
        }));
      } catch {
        // Ignore non-fatal balance check error
      }
    }
    void fetchProviderBalance();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const emailNeedsVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);

  // Sync user profile & subcollections in real time via Firestore onSnapshot
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      if (!isPreviewMode) {
        setProfile(null);
        setOrders([]);
        setDeposits([]);
        setTickets([]);
      }
      return;
    }

    const uid = firebaseUser.uid;
    const fallbackName =
      firebaseUser.displayName ||
      (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Creator');

    if (!firebaseUser.emailVerified) {
      // Hold local profile representation until user clicks verification link (keeps rules strict)
      const now = new Date().toISOString();
      setProfile({
        uid,
        email: firebaseUser.email || '',
        displayName: fallbackName.slice(0, 80),
        balance: 25,
        totalSpent: 0,
        totalOrders: 0,
        vipTier: 'Standard',
        vipDiscountPct: 0,
        currency: 'USD',
        resellerApiKey: generateAlphaNumToken('nx_live_', 24),
        referralCode: `NX${uid.slice(0, 8).toUpperCase()}`,
        createdAt: now,
        updatedAt: now,
      });
      setOrders([]);
      setDeposits([]);
      setTickets([]);
      return;
    }

    let cancelled = false;
    const userRef = doc(db, 'users', uid);

    async function ensureUserDoc() {
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists() && !cancelled) {
          await setDoc(userRef, {
            uid,
            email: (firebaseUser!.email || 'user@nexussmm.app').slice(0, 254),
            displayName: fallbackName.slice(0, 80),
            balance: 25.0,
            totalSpent: 0,
            totalOrders: 0,
            vipTier: 'Standard',
            vipDiscountPct: 0,
            currency: 'USD',
            resellerApiKey: generateAlphaNumToken('nx_live_', 24),
            referralCode: `NX${uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase() || 'CREATOR1'}`,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    }

    void ensureUserDoc();

    const unsubProfile = onSnapshot(
      userRef,
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        setProfile({
          uid: String(d.uid || uid),
          email: String(d.email || firebaseUser.email || ''),
          displayName: String(d.displayName || fallbackName),
          balance: Number(d.balance ?? 0),
          totalSpent: Number(d.totalSpent ?? 0),
          totalOrders: Number(d.totalOrders ?? 0),
          vipTier: (d.vipTier as UserProfile['vipTier']) || 'Standard',
          vipDiscountPct: Number(d.vipDiscountPct ?? 0),
          currency: (d.currency as CurrencyCode) || 'USD',
          resellerApiKey: String(d.resellerApiKey || ''),
          referralCode: String(d.referralCode || ''),
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        });
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const ordersPath = `users/${uid}/orders`;
    const ordersQ = query(
      collection(db, ordersPath),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubOrders = onSnapshot(
      ordersQ,
      (snap) => {
        setOrders(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              ownerId: String(d.ownerId),
              orderNumber: String(d.orderNumber),
              providerOrderId: String(d.providerOrderId),
              platform: d.platform as SmmOrder['platform'],
              category: String(d.category),
              serviceId: String(d.serviceId),
              serviceName: String(d.serviceName),
              link: String(d.link),
              quantity: Number(d.quantity ?? 0),
              charge: Number(d.charge ?? 0),
              startCount: Number(d.startCount ?? 0),
              remains: Number(d.remains ?? 0),
              status: d.status as SmmOrder['status'],
              refillAvailable: Boolean(d.refillAvailable),
              source: d.source === 'live' ? 'live' : 'simulated',
              createdAt: toIsoString(d.createdAt),
              updatedAt: toIsoString(d.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, ordersPath)
    );

    const depositsPath = `users/${uid}/deposits`;
    const depositsQ = query(
      collection(db, depositsPath),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const unsubDeposits = onSnapshot(
      depositsQ,
      (snap) => {
        setDeposits(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              ownerId: String(d.ownerId),
              amount: Number(d.amount ?? 0),
              bonusAmount: Number(d.bonusAmount ?? 0),
              method: d.method as DepositMethod,
              reference: String(d.reference),
              status: d.status === 'Pending' ? 'Pending' : 'Completed',
              createdAt: toIsoString(d.createdAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, depositsPath)
    );

    const ticketsPath = `users/${uid}/tickets`;
    const ticketsQ = query(
      collection(db, ticketsPath),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const unsubTickets = onSnapshot(
      ticketsQ,
      (snap) => {
        setTickets(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              ownerId: String(d.ownerId),
              subject: String(d.subject),
              category: d.category as TicketCategory,
              orderRef: String(d.orderRef || ''),
              message: String(d.message),
              status: d.status as SupportTicket['status'],
              replyCount: Number(d.replyCount ?? 0),
              lastReply: String(d.lastReply || ''),
              createdAt: toIsoString(d.createdAt),
              updatedAt: toIsoString(d.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, ticketsPath)
    );

    return () => {
      cancelled = true;
      unsubProfile();
      unsubOrders();
      unsubDeposits();
      unsubTickets();
    };
  }, [authReady, firebaseUser, isPreviewMode]);

  // --- Auth Actions ---
  const signInWithEmail = useCallback(
    async (email: string, password: string, keepSignedIn: boolean) => {
      await applyAuthPersistence(keepSignedIn);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setIsPreviewMode(false);
      showToast('success', `Welcome back, ${cred.user.displayName || cred.user.email}`);
    },
    [showToast]
  );

  const registerWithEmail = useCallback(
    async (displayName: string, email: string, password: string, keepSignedIn: boolean) => {
      await applyAuthPersistence(keepSignedIn);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = displayName.trim().slice(0, 80) || email.split('@')[0];
      await updateProfile(cred.user, { displayName: cleanName });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-fatal if verification email rate-limited
      }
      setIsPreviewMode(false);
      showToast('info', 'Account created! Check your inbox to verify your email for cloud sync.');
    },
    [showToast]
  );

  const signInWithGoogle = useCallback(
    async (keepSignedIn: boolean) => {
      await applyAuthPersistence(keepSignedIn);
      const cred = await signInWithPopup(auth, googleProvider);
      setIsPreviewMode(false);
      showToast('success', `Signed in as ${cred.user.displayName || cred.user.email}`);
    },
    [showToast]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    showToast('success', 'Verification link resent to your email.');
  }, [showToast]);

  const refreshEmailVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) {
      setFirebaseUser({ ...auth.currentUser } as User);
      showToast('success', 'Email verified! Full real-time cloud sync is now active.');
    } else {
      showToast('info', 'Still waiting for email verification. Click the link in your inbox.');
    }
  }, [showToast]);

  const enterPreviewMode = useCallback(() => {
    setIsPreviewMode(true);
    showToast('info', 'Entered live interactive preview session.');
  }, [showToast]);

  const logout = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setIsPreviewMode(false);
    setProfile(null);
    setOrders([]);
    setDeposits([]);
    setTickets([]);
    showToast('info', 'Signed out safely.');
  }, [firebaseUser, showToast]);

  // --- Panel Actions ---
  const placeOrder = useCallback(
    async (input: { service: SmmService; link: string; quantity: number }): Promise<boolean> => {
      if (!profile) return false;
      const check = validateOrderInput(
        input.service,
        input.link,
        input.quantity,
        profile.balance,
        profile.vipDiscountPct
      );
      if (!check.valid) {
        showToast('error', check.errors[0]);
        return false;
      }

      let providerOrderId = String(843000 + Math.floor(Math.random() * 90000));
      let source: 'live' | 'simulated' = 'simulated';

      if (firebaseUser) {
        const token = await firebaseUser.getIdToken();
        const resp = await fetch('/api/smm/order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            service: input.service.service,
            link: input.link.trim(),
            quantity: input.quantity,
          }),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          providerOrderId?: string;
          source?: 'live' | 'simulated';
          error?: string;
        };
        if (!resp.ok || !data.ok) {
          showToast('error', data.error || 'Could not submit order to SMM provider.');
          return false;
        }
        providerOrderId = data.providerOrderId || providerOrderId;
        source = data.source || 'simulated';
      }

      const nextBalance = Math.max(0, Math.round((profile.balance - check.charge) * 10000) / 10000);
      const nextSpent = Math.round((profile.totalSpent + check.charge) * 10000) / 10000;
      const nextOrdersCount = profile.totalOrders + 1;
      const nextTier = computeVipTier(nextSpent);
      const orderDocId = `ord_${Date.now()}_${Math.floor(Math.random() * 999)}`;

      if (firebaseUser && firebaseUser.emailVerified) {
        const uid = firebaseUser.uid;
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'users', uid, 'orders', orderDocId), {
            ownerId: uid,
            orderNumber: providerOrderId,
            providerOrderId,
            platform: input.service.platform,
            category: input.service.category.slice(0, 160),
            serviceId: input.service.service.slice(0, 32),
            serviceName: input.service.name.slice(0, 200),
            link: input.link.trim().slice(0, 500),
            quantity: input.quantity,
            charge: check.charge,
            startCount: 0,
            remains: input.quantity,
            status: 'In Progress',
            refillAvailable: Boolean(input.service.refill),
            source,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'users', uid), {
            balance: nextBalance,
            totalSpent: nextSpent,
            totalOrders: nextOrdersCount,
            vipTier: nextTier.vipTier,
            vipDiscountPct: nextTier.vipDiscountPct,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}/orders/${orderDocId}`);
        }
      } else {
        const now = new Date().toISOString();
        const newOrder: SmmOrder = {
          id: orderDocId,
          ownerId: profile.uid,
          orderNumber: providerOrderId,
          providerOrderId,
          platform: input.service.platform,
          category: input.service.category,
          serviceId: input.service.service,
          serviceName: input.service.name,
          link: input.link.trim(),
          quantity: input.quantity,
          charge: check.charge,
          startCount: 0,
          remains: input.quantity,
          status: 'In Progress',
          refillAvailable: Boolean(input.service.refill),
          source,
          createdAt: now,
          updatedAt: now,
        };
        setOrders((prev) => [newOrder, ...prev]);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                balance: nextBalance,
                totalSpent: nextSpent,
                totalOrders: nextOrdersCount,
                vipTier: nextTier.vipTier,
                vipDiscountPct: nextTier.vipDiscountPct,
                updatedAt: now,
              }
            : prev
        );
      }

      showToast(
        'success',
        `Order #${providerOrderId} placed${source === 'live' ? ' via NSBoostBD' : ''}!`
      );
      return true;
    },
    [profile, firebaseUser, showToast]
  );

  const placeMassOrders = useCallback(
    async (rows: ParsedMassOrderRow[]): Promise<number> => {
      if (!profile) return 0;
      const validRows = rows.filter((r) => r.valid && r.service);
      if (validRows.length === 0) {
        showToast('error', 'No valid mass order lines to submit.');
        return 0;
      }

      const totalRequired = validRows.reduce((sum, r) => sum + r.charge, 0);
      if (totalRequired > profile.balance + 0.0001) {
        showToast('error', 'Insufficient balance for total mass order cost.');
        return 0;
      }

      let placed = 0;
      let runningBalance = profile.balance;
      let runningSpent = profile.totalSpent;
      let runningOrders = profile.totalOrders;
      const createdLocal: SmmOrder[] = [];

      const batch = firebaseUser && firebaseUser.emailVerified ? writeBatch(db) : null;
      const token = firebaseUser ? await firebaseUser.getIdToken() : null;

      for (const row of validRows) {
        if (!row.service) continue;
        let providerOrderId = String(844000 + Math.floor(Math.random() * 90000));
        let source: 'live' | 'simulated' = 'simulated';

        if (token) {
          try {
            const resp = await fetch('/api/smm/order', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                service: row.service.service,
                link: row.link,
                quantity: row.quantity,
              }),
            });
            const data = (await resp.json()) as {
              ok?: boolean;
              providerOrderId?: string;
              source?: 'live' | 'simulated';
            };
            if (!resp.ok || !data.ok) continue;
            providerOrderId = data.providerOrderId || providerOrderId;
            source = data.source || 'simulated';
          } catch {
            continue;
          }
        }

        const { totalCharge } = calculateOrderPricing(
          row.service.rate,
          row.quantity,
          profile.vipDiscountPct
        );
        runningBalance = Math.max(0, Math.round((runningBalance - totalCharge) * 10000) / 10000);
        runningSpent = Math.round((runningSpent + totalCharge) * 10000) / 10000;
        runningOrders += 1;
        placed += 1;

        const orderDocId = `ord_${Date.now()}_${placed}_${Math.floor(Math.random() * 999)}`;
        if (batch && firebaseUser) {
          batch.set(doc(db, 'users', firebaseUser.uid, 'orders', orderDocId), {
            ownerId: firebaseUser.uid,
            orderNumber: providerOrderId,
            providerOrderId,
            platform: row.service.platform,
            category: row.service.category.slice(0, 160),
            serviceId: row.service.service.slice(0, 32),
            serviceName: row.service.name.slice(0, 200),
            link: row.link.slice(0, 500),
            quantity: row.quantity,
            charge: totalCharge,
            startCount: 0,
            remains: row.quantity,
            status: 'In Progress',
            refillAvailable: Boolean(row.service.refill),
            source,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const now = new Date().toISOString();
          createdLocal.push({
            id: orderDocId,
            ownerId: profile.uid,
            orderNumber: providerOrderId,
            providerOrderId,
            platform: row.service.platform,
            category: row.service.category,
            serviceId: row.service.service,
            serviceName: row.service.name,
            link: row.link,
            quantity: row.quantity,
            charge: totalCharge,
            startCount: 0,
            remains: row.quantity,
            status: 'In Progress',
            refillAvailable: Boolean(row.service.refill),
            source,
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      if (placed === 0) {
        showToast('error', 'No mass orders were accepted.');
        return 0;
      }

      const nextTier = computeVipTier(runningSpent);
      if (batch && firebaseUser) {
        try {
          batch.update(doc(db, 'users', firebaseUser.uid), {
            balance: runningBalance,
            totalSpent: runningSpent,
            totalOrders: runningOrders,
            vipTier: nextTier.vipTier,
            vipDiscountPct: nextTier.vipDiscountPct,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/orders`);
        }
      } else {
        const now = new Date().toISOString();
        setOrders((prev) => [...createdLocal, ...prev]);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                balance: runningBalance,
                totalSpent: runningSpent,
                totalOrders: runningOrders,
                vipTier: nextTier.vipTier,
                vipDiscountPct: nextTier.vipDiscountPct,
                updatedAt: now,
              }
            : prev
        );
      }

      showToast('success', `${placed} mass order${placed > 1 ? 's' : ''} queued successfully.`);
      return placed;
    },
    [profile, firebaseUser, showToast]
  );

  const refreshOrderStatus = useCallback(
    async (order: SmmOrder) => {
      if (order.status === 'Completed' || order.status === 'Canceled') {
        showToast('info', `Order #${order.orderNumber} is already ${order.status}.`);
        return;
      }

      let nextStatus: SmmOrder['status'] = order.remains <= order.quantity * 0.25 ? 'Completed' : 'In Progress';
      let nextStart = order.startCount || 450;
      let nextRemains =
        nextStatus === 'Completed' ? 0 : Math.max(0, Math.floor(order.remains * 0.45));

      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          const resp = await fetch('/api/smm/order-status', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ order: order.providerOrderId }),
          });
          if (resp.ok) {
            const data = (await resp.json()) as {
              ok?: boolean;
              source?: 'live' | 'simulated';
              status?: SmmOrder['status'];
              startCount?: number;
              remains?: number;
            };
            if (data.ok && data.source === 'live' && data.status) {
              nextStatus = data.status;
              nextStart = data.startCount ?? nextStart;
              nextRemains = data.remains ?? nextRemains;
            }
          }
        } catch {
          // Use calculated progress fallback
        }
      }

      if (firebaseUser && firebaseUser.emailVerified) {
        const path = `users/${firebaseUser.uid}/orders/${order.id}`;
        try {
          await updateDoc(doc(db, path), {
            status: nextStatus,
            startCount: nextStart,
            remains: nextRemains,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  status: nextStatus,
                  startCount: nextStart,
                  remains: nextRemains,
                  updatedAt: new Date().toISOString(),
                }
              : o
          )
        );
      }

      showToast('success', `Order #${order.orderNumber} synced: ${nextStatus}`);
    },
    [firebaseUser, showToast]
  );

  const requestOrderRefill = useCallback(
    async (order: SmmOrder) => {
      if (!order.refillAvailable) {
        showToast('error', 'Refill is not enabled for this service.');
        return;
      }
      if (firebaseUser) {
        const token = await firebaseUser.getIdToken();
        const resp = await fetch('/api/smm/refill', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ order: order.providerOrderId }),
        });
        if (!resp.ok) {
          const data = (await resp.json().catch(() => ({}))) as { error?: string };
          showToast('error', data.error || 'Refill request failed.');
          return;
        }
      }
      showToast('success', `30-Day Refill triggered for Order #${order.orderNumber}.`);
    },
    [firebaseUser, showToast]
  );

  const cancelOrder = useCallback(
    async (order: SmmOrder) => {
      if (order.status === 'Completed' || order.status === 'Canceled') return;
      if (firebaseUser) {
        const token = await firebaseUser.getIdToken();
        await fetch('/api/smm/cancel', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ order: order.providerOrderId }),
        }).catch(() => {});
      }

      if (firebaseUser && firebaseUser.emailVerified) {
        const path = `users/${firebaseUser.uid}/orders/${order.id}`;
        try {
          await updateDoc(doc(db, path), {
            status: 'Canceled',
            remains: order.remains,
            startCount: order.startCount,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id ? { ...o, status: 'Canceled', updatedAt: new Date().toISOString() } : o
          )
        );
      }
      showToast('info', `Order #${order.orderNumber} marked as canceled.`);
    },
    [firebaseUser, showToast]
  );

  const addFunds = useCallback(
    async (input: { amount: number; method: DepositMethod }): Promise<boolean> => {
      if (!profile) return false;
      const cleanAmount = Math.round(input.amount * 100) / 100;
      if (!Number.isFinite(cleanAmount) || cleanAmount < 5 || cleanAmount > 100000) {
        showToast('error', 'Deposit amount must be between $5 and $100,000.');
        return false;
      }

      const bonusAmount =
        input.method === 'USDT (TRC-20)' ? Math.round(cleanAmount * 0.1 * 100) / 100 : 0;
      const totalCredit = Math.round((cleanAmount + bonusAmount) * 100) / 100;
      const nextBalance = Math.round((profile.balance + totalCredit) * 10000) / 10000;
      const depId = `dep_${Date.now()}_${Math.floor(Math.random() * 999)}`;
      const reference = `NX-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

      if (firebaseUser && firebaseUser.emailVerified) {
        const uid = firebaseUser.uid;
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'users', uid, 'deposits', depId), {
            ownerId: uid,
            amount: cleanAmount,
            bonusAmount,
            method: input.method,
            reference,
            status: 'Completed',
            createdAt: serverTimestamp(),
          });
          batch.update(doc(db, 'users', uid), {
            balance: nextBalance,
            totalSpent: profile.totalSpent,
            totalOrders: profile.totalOrders,
            vipTier: profile.vipTier,
            vipDiscountPct: profile.vipDiscountPct,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}/deposits/${depId}`);
        }
      } else {
        const now = new Date().toISOString();
        setDeposits((prev) => [
          {
            id: depId,
            ownerId: profile.uid,
            amount: cleanAmount,
            bonusAmount,
            method: input.method,
            reference,
            status: 'Completed',
            createdAt: now,
          },
          ...prev,
        ]);
        setProfile((prev) => (prev ? { ...prev, balance: nextBalance, updatedAt: now } : prev));
      }

      showToast(
        'success',
        bonusAmount > 0
          ? `Added $${cleanAmount.toFixed(2)} + $${bonusAmount.toFixed(2)} crypto bonus!`
          : `Added $${cleanAmount.toFixed(2)} to your Nexus wallet.`
      );
      return true;
    },
    [profile, firebaseUser, showToast]
  );

  const createTicket = useCallback(
    async (input: {
      subject: string;
      category: TicketCategory;
      orderRef: string;
      message: string;
    }): Promise<boolean> => {
      if (!profile) return false;
      const subject = input.subject.trim().slice(0, 140);
      const message = input.message.trim().slice(0, 2000);
      const orderRef = input.orderRef.trim().slice(0, 64);

      if (subject.length < 3 || message.length < 5) {
        showToast('error', 'Please enter a subject (3+ chars) and detailed message (5+ chars).');
        return false;
      }

      const ticketId = `tkt_${Date.now()}_${Math.floor(Math.random() * 999)}`;
      if (firebaseUser && firebaseUser.emailVerified) {
        const uid = firebaseUser.uid;
        try {
          await setDoc(doc(db, 'users', uid, 'tickets', ticketId), {
            ownerId: uid,
            subject,
            category: input.category,
            orderRef,
            message,
            status: 'Open',
            replyCount: 0,
            lastReply: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}/tickets/${ticketId}`);
        }
      } else {
        const now = new Date().toISOString();
        setTickets((prev) => [
          {
            id: ticketId,
            ownerId: profile.uid,
            subject,
            category: input.category,
            orderRef,
            message,
            status: 'Open',
            replyCount: 0,
            lastReply: '',
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ]);
      }

      showToast('success', 'Support ticket opened. Our 24/7 desk has received your request.');
      return true;
    },
    [profile, firebaseUser, showToast]
  );

  const replyToTicket = useCallback(
    async (ticket: SupportTicket, replyText: string): Promise<boolean> => {
      const clean = replyText.trim().slice(0, 1000);
      if (clean.length < 2) return false;

      if (firebaseUser && firebaseUser.emailVerified) {
        const path = `users/${firebaseUser.uid}/tickets/${ticket.id}`;
        try {
          await updateDoc(doc(db, path), {
            lastReply: clean,
            replyCount: ticket.replyCount + 1,
            status: 'Open',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticket.id
              ? {
                  ...t,
                  lastReply: clean,
                  replyCount: t.replyCount + 1,
                  updatedAt: new Date().toISOString(),
                }
              : t
          )
        );
      }

      showToast('success', 'Reply added to ticket.');
      return true;
    },
    [firebaseUser, showToast]
  );

  const resolveTicket = useCallback(
    async (ticket: SupportTicket) => {
      if (ticket.status === 'Resolved') return;
      if (firebaseUser && firebaseUser.emailVerified) {
        const path = `users/${firebaseUser.uid}/tickets/${ticket.id}`;
        try {
          await updateDoc(doc(db, path), {
            status: 'Resolved',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticket.id
              ? { ...t, status: 'Resolved', updatedAt: new Date().toISOString() }
              : t
          )
        );
      }
      showToast('info', 'Ticket marked as resolved.');
    },
    [firebaseUser, showToast]
  );

  const updateProfileSettings = useCallback(
    async (input: { displayName: string; currency: CurrencyCode }) => {
      if (!profile) return;
      const cleanName = input.displayName.trim().slice(0, 80);
      if (!cleanName) {
        showToast('error', 'Display name cannot be empty.');
        return;
      }

      if (firebaseUser && firebaseUser.emailVerified) {
        const path = `users/${firebaseUser.uid}`;
        try {
          await updateDoc(doc(db, path), {
            displayName: cleanName,
            currency: input.currency,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: cleanName,
                currency: input.currency,
                updatedAt: new Date().toISOString(),
              }
            : prev
        );
      }
      showToast('success', 'Account settings saved and synced.');
    },
    [profile, firebaseUser, showToast]
  );

  const rotateResellerApiKey = useCallback(async () => {
    if (!profile) return;
    const nextKey = generateAlphaNumToken('nx_live_', 24);
    if (firebaseUser && firebaseUser.emailVerified) {
      const path = `users/${firebaseUser.uid}`;
      try {
        await updateDoc(doc(db, path), {
          resellerApiKey: nextKey,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setProfile((prev) =>
        prev ? { ...prev, resellerApiKey: nextKey, updatedAt: new Date().toISOString() } : prev
      );
    }
    showToast('success', 'New Nexus Reseller API key generated.');
  }, [profile, firebaseUser, showToast]);

  return {
    authReady,
    firebaseUser,
    isPreviewMode,
    emailNeedsVerification,
    services,
    servicesLoading,
    refreshServices: () => loadCatalog(true),
    providerStatus,
    profile,
    orders,
    deposits,
    tickets,
    toast,
    dismissToast: () => setToast(null),
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    resendVerificationEmail,
    refreshEmailVerification,
    enterPreviewMode,
    logout,
    placeOrder,
    placeMassOrders,
    refreshOrderStatus,
    requestOrderRefill,
    cancelOrder,
    addFunds,
    createTicket,
    replyToTicket,
    resolveTicket,
    updateProfileSettings,
    rotateResellerApiKey,
  };
}
