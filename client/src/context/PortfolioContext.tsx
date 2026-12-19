import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import type { PublicPortfolioPayload } from '../types/portfolio';

interface PortfolioContextValue {
  data: PublicPortfolioPayload | null;
  loading: boolean;
  error: string | null;
  refreshPortfolio: () => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextValue>({
  data: null,
  loading: true,
  error: null,
  refreshPortfolio: async () => undefined,
});

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PublicPortfolioPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshPortfolio = useCallback(async () => {
    try {
      setError(null);
      const payload = await apiRequest<PublicPortfolioPayload>('/api/public/portfolio');
      setData(payload);

      // Apply live CSS theme colors from Admin Appearance settings
      if (payload.appearance) {
        const root = document.documentElement;
        root.style.setProperty('--nn-primary', payload.appearance.primaryColor || '#00E5FF');
        root.style.setProperty('--nn-secondary', payload.appearance.secondaryColor || '#8B5CF6');
        root.style.setProperty('--nn-accent', payload.appearance.accentColor || '#2563EB');
      }

      // Apply SEO metadata dynamically
      if (payload.seo) {
        if (payload.seo.pageTitle) document.title = payload.seo.pageTitle;
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc && payload.seo.metaDescription) {
          metaDesc.setAttribute('content', payload.seo.metaDescription);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portfolio data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPortfolio();
  }, [refreshPortfolio]);

  return (
    <PortfolioContext.Provider value={{ data, loading, error, refreshPortfolio }}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  return useContext(PortfolioContext);
}
