import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './components/LandingPage';
import { DashboardShell } from './components/dashboard/DashboardShell';
import { NexusLogoMark } from './components/BrandIcons';
import { useNexusStore } from './hooks/useNexusStore';
import type { CurrencyCode, PlatformId } from './types';

function NexusApp() {
  const store = useNexusStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [landingCurrency, setLandingCurrency] = useState<CurrencyCode>('USD');
  const [pendingQuickOrder, setPendingQuickOrder] = useState<{
    platform?: PlatformId;
    serviceId?: string;
    link?: string;
    quantity?: number;
  } | null>(null);

  function openAuth(mode: 'signin' | 'signup') {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }

  function handleQuickOrderIntent(payload: {
    platform: PlatformId;
    serviceId: string;
    link: string;
    quantity: number;
  }) {
    setPendingQuickOrder(payload);
    openAuth('signup');
  }

  const showDashboard = Boolean(store.profile && (store.firebaseUser || store.isPreviewMode));

  return (
    <>
      {!store.authReady ? (
        <div className="min-h-screen bg-[#080c16] flex flex-col items-center justify-center gap-3 text-slate-300">
          <NexusLogoMark className="w-12 h-12 animate-pulse" />
          <p className="text-sm font-medium">Restoring your synced Nexus SMM session...</p>
        </div>
      ) : showDashboard && store.profile ? (
        <DashboardShell
          profile={store.profile}
          services={store.services}
          servicesLoading={store.servicesLoading}
          onRefreshServices={store.refreshServices}
          orders={store.orders}
          deposits={store.deposits}
          tickets={store.tickets}
          providerStatus={store.providerStatus}
          isPreviewMode={store.isPreviewMode}
          emailNeedsVerification={store.emailNeedsVerification}
          initialPrefill={pendingQuickOrder}
          onClearPrefill={() => setPendingQuickOrder(null)}
          onOpenAuth={openAuth}
          onResendVerification={store.resendVerificationEmail}
          onRefreshVerification={store.refreshEmailVerification}
          onPlaceOrder={store.placeOrder}
          onPlaceMassOrders={store.placeMassOrders}
          onRefreshOrder={store.refreshOrderStatus}
          onRefillOrder={store.requestOrderRefill}
          onCancelOrder={store.cancelOrder}
          onAddFunds={store.addFunds}
          onCreateTicket={store.createTicket}
          onReplyTicket={store.replyToTicket}
          onResolveTicket={store.resolveTicket}
          onSaveSettings={store.updateProfileSettings}
          onRotateApiKey={store.rotateResellerApiKey}
          onSendPasswordReset={store.sendPasswordReset}
          onLogout={store.logout}
        />
      ) : (
        <LandingPage
          services={store.services}
          currency={landingCurrency}
          onChangeCurrency={setLandingCurrency}
          onOpenAuth={openAuth}
          onQuickOrderIntent={handleQuickOrderIntent}
          onEnterPreview={store.enterPreviewMode}
        />
      )}

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSignInEmail={store.signInWithEmail}
        onRegisterEmail={store.registerWithEmail}
        onSignInGoogle={store.signInWithGoogle}
        onSendPasswordReset={store.sendPasswordReset}
        onEnterPreview={store.enterPreviewMode}
      />

      {store.toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md flex items-center gap-3 text-xs sm:text-sm ${
            store.toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100'
              : store.toast.type === 'error'
                ? 'bg-rose-950/90 border-rose-500/40 text-rose-100'
                : 'bg-[#10182b]/95 border-cyan-500/40 text-cyan-100'
          }`}
        >
          {store.toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : store.toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-cyan-400 shrink-0" />
          )}
          <span className="flex-1">{store.toast.message}</span>
          <button
            type="button"
            onClick={store.dismissToast}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NexusApp />
    </ErrorBoundary>
  );
}
