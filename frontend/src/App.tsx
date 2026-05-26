import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from '@/lib/query-client';
import { api, tokenStore } from '@/lib/api';
import { CommandPaletteProvider } from '@/components/CommandPalette';
import { CampaignsListPage } from '@/pages/CampaignsListPage';
import { CampaignDetailPage } from '@/pages/CampaignDetailPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const useDevTokenBoot = () => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const existing = tokenStore.get();
    if (existing) { setReady(true); return; }
    api.getDevToken()
      .then(({ token }) => tokenStore.set(token))
      .catch(() => { /* sem auth: backend ainda devolve usuário demo */ })
      .finally(() => setReady(true));
  }, []);
  return ready;
};

export const App = () => {
  const ready = useDevTokenBoot();
  if (!ready) return null;
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <CommandPaletteProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/campanhas" replace />} />
            <Route path="/campanhas" element={<CampaignsListPage />} />
            <Route path="/campanhas/:slug" element={<CampaignDetailPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <Toaster position="top-right" richColors closeButton />
        </CommandPaletteProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};
