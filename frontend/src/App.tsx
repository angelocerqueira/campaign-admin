import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from '@/lib/query-client';
import { CampaignsListPage } from '@/pages/CampaignsListPage';
import { CampaignDetailPage } from '@/pages/CampaignDetailPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/campanhas" replace />} />
        <Route path="/campanhas" element={<CampaignsListPage />} />
        <Route path="/campanhas/:slug" element={<CampaignDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster position="top-right" richColors closeButton />
    </BrowserRouter>
  </QueryClientProvider>
);
