import { QueryClient } from '@tanstack/react-query';

export interface CacheConfig {
  staleTime: number;
  cacheTime: number;
  refetchOnWindowFocus: boolean;
  retry: number;
}

export const CACHE_CONFIGS = {
  // Cache long pour les données statiques
  STATIC: {
    staleTime: 10 * 60 * 1000, // 10 minutes
    cacheTime: 30 * 60 * 1000, // 30 minutes
    refetchOnWindowFocus: false,
    retry: 1
  },
  
  // Cache moyen pour les données semi-statiques
  SEMI_STATIC: {
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 15 * 60 * 1000, // 15 minutes
    refetchOnWindowFocus: false,
    retry: 1
  },
  
  // Cache court pour les données dynamiques
  DYNAMIC: {
    staleTime: 1 * 60 * 1000, // 1 minute
    cacheTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
    retry: 2
  },
  
  // Cache très court pour les données temps réel
  REALTIME: {
    staleTime: 30 * 1000, // 30 secondes
    cacheTime: 2 * 60 * 1000, // 2 minutes
    refetchOnWindowFocus: true,
    retry: 3
  }
} as const;

export const CACHE_KEYS = {
  // Utilisateurs
  USERS: 'users',
  USER_STATS: 'user-stats',
  AGENTS: 'agents',
  STAFF: 'staff',
  MANAGERS: 'managers',
  
  // Lottos
  LOTTOS: 'lottos',
  LOTTO_TEMPLATES: 'lotto-templates',
  LOTTO_PARTICIPATIONS: 'lotto-participations',
  LOTTO_STATS: 'lotto-stats',
  
  // Portefeuilles
  AGENT_WALLETS: 'agent-wallets',
  STAFF_WALLETS: 'staff-wallets',
  WALLET_STATS: 'wallet-stats',
  
  // Transactions et historiques
  TRANSACTIONS: 'transactions',
  CREDIT_HISTORY: 'credit-history',
  TRANSFER_TRACKING: 'transfer-tracking',
  APPROVAL_HISTORY: 'approval-history',
  
  // Tickets et paiements
  PAID_TICKETS: 'paid-tickets',
  TICKET_ANALYSIS: 'ticket-analysis',
  
  // Configuration
  COMMISSION_CONFIG: 'commission-config',
  PAYMENT_LIMITS: 'payment-limits',
  PRINTER_CONFIG: 'printer-config',
  
  // Dashboard
  DASHBOARD_STATS: 'dashboard-stats'
} as const;

export class CacheService {
  private static queryClient: QueryClient;
  
  static initialize(queryClient: QueryClient) {
    this.queryClient = queryClient;
  }
  
  // Invalider le cache pour des clés spécifiques
  static invalidateQueries(keys: string[]) {
    if (!this.queryClient) return;
    
    keys.forEach(key => {
      this.queryClient.invalidateQueries({ queryKey: [key] });
    });
  }
  
  // Invalider tout le cache
  static invalidateAll() {
    if (!this.queryClient) return;
    this.queryClient.invalidateQueries();
  }
  
  // Précharger des données
  static prefetchQuery(key: string, queryFn: () => Promise<any>, config?: CacheConfig) {
    if (!this.queryClient) return;
    
    return this.queryClient.prefetchQuery({
      queryKey: [key],
      queryFn,
      ...config
    });
  }
  
  // Mettre à jour le cache manuellement
  static setQueryData(key: string, data: any) {
    if (!this.queryClient) return;
    this.queryClient.setQueryData([key], data);
  }
  
  // Obtenir des données du cache
  static getQueryData(key: string) {
    if (!this.queryClient) return null;
    return this.queryClient.getQueryData([key]);
  }
  
  // Cache persistant (localStorage)
  static setLocalCache(key: string, data: any, ttlMinutes: number = 60) {
    try {
      const item = {
        data,
        expiry: Date.now() + (ttlMinutes * 60 * 1000),
        timestamp: Date.now()
      };
      localStorage.setItem(`cache_${key}`, JSON.stringify(item));
    } catch (error) {
      console.warn('Failed to set local cache:', error);
    }
  }
  
  static getLocalCache(key: string) {
    try {
      const item = localStorage.getItem(`cache_${key}`);
      if (!item) return null;
      
      const parsed = JSON.parse(item);
      if (Date.now() > parsed.expiry) {
        localStorage.removeItem(`cache_${key}`);
        return null;
      }
      
      return parsed.data;
    } catch (error) {
      console.warn('Failed to get local cache:', error);
      return null;
    }
  }
  
  static clearLocalCache(key?: string) {
    try {
      if (key) {
        localStorage.removeItem(`cache_${key}`);
      } else {
        // Supprimer tous les caches
        Object.keys(localStorage).forEach(storageKey => {
          if (storageKey.startsWith('cache_')) {
            localStorage.removeItem(storageKey);
          }
        });
      }
    } catch (error) {
      console.warn('Failed to clear local cache:', error);
    }
  }
}