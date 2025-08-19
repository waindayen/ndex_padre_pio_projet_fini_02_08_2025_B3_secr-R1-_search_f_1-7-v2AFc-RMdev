import { useQuery } from '@tanstack/react-query';
import { CreditHistoryService, CreditHistoryEntry } from '../../services/admin/creditHistory';
import { TransferTrackingService, TransferRecord } from '../../services/manager/transferTracking';
import { CACHE_KEYS, CACHE_CONFIGS } from '../../services/cache/cacheService';

interface HistoryFilters {
  startDate?: string;
  endDate?: string;
  recipientType?: 'agent' | 'staff';
  searchTerm?: string;
}

interface TransferFilters {
  searchTerm?: string;
  startDate?: string;
  endDate?: string;
  transferType?: 'all' | 'agent_to_staff' | 'staff_to_staff' | 'staff_to_agent';
  page?: number;
  limit?: number;
}

interface PaginatedTransfers {
  transfers: TransferRecord[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
}

// Hook pour l'historique des crédits
export function useCreditHistory(filters?: HistoryFilters) {
  return useQuery({
    queryKey: [CACHE_KEYS.CREDIT_HISTORY, filters],
    queryFn: async (): Promise<CreditHistoryEntry[]> => {
      console.log('Fetching credit history...');
      const history = await CreditHistoryService.getCreditHistory(filters);
      console.log(`Loaded ${history.length} credit history entries`);
      return history;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour le suivi des transferts
export function useTransferTracking(filters?: TransferFilters) {
  return useQuery({
    queryKey: [CACHE_KEYS.TRANSFER_TRACKING, filters],
    queryFn: async (): Promise<PaginatedTransfers> => {
      console.log('Fetching transfer tracking...');
      const transfers = await TransferTrackingService.getTransfers(filters);
      console.log(`Loaded ${transfers.transfers.length} transfer records (page ${transfers.currentPage}/${transfers.totalPages})`);
      return transfers;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour les statistiques des transferts
export function useTransferStats(filters?: TransferFilters) {
  return useQuery({
    queryKey: [CACHE_KEYS.TRANSFER_TRACKING, 'stats', filters],
    queryFn: async (): Promise<{
      total: number;
      agentToStaff: number;
      staffToStaff: number;
      staffToAgent: number;
      totalAmount: number;
      totalFees: number;
    }> => {
      console.log('Calculating transfer stats...');
      const stats = await TransferTrackingService.getTransferStats(filters);
      console.log('Transfer stats calculated:', stats);
      return stats;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour l'historique des crédits avec totaux mensuels
export function useCreditHistoryWithTotals(filters?: HistoryFilters) {
  return useQuery({
    queryKey: [CACHE_KEYS.CREDIT_HISTORY, 'with-totals', filters],
    queryFn: async (): Promise<{
      history: CreditHistoryEntry[];
      monthlyTotals: { [key: string]: number };
      currentMonthTotal: number;
    }> => {
      console.log('Fetching credit history with totals...');
      const history = await CreditHistoryService.getCreditHistory(filters);
      
      // Calculer les totaux mensuels
      const monthlyTotals: { [key: string]: number } = {};
      let currentMonthTotal = 0;
      
      const now = new Date();
      const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      
      history.forEach(item => {
        const date = new Date(item.createdAt);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        if (!monthlyTotals[monthKey]) {
          monthlyTotals[monthKey] = 0;
        }
        
        monthlyTotals[monthKey] += item.amount;
        
        if (monthKey === currentMonthKey) {
          currentMonthTotal += item.amount;
        }
      });
      
      console.log(`Loaded ${history.length} credit history entries with monthly totals`);
      return { history, monthlyTotals, currentMonthTotal };
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}