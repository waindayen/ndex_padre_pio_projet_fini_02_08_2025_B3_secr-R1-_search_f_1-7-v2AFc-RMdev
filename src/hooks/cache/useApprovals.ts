import { useQuery } from '@tanstack/react-query';
import { LottoPrizeService, ApprovalRequest } from '../../services/lotto/prize';
import { CACHE_KEYS, CACHE_CONFIGS } from '../../services/cache/cacheService';

interface ApprovalStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

// Hook pour récupérer les demandes d'approbation
export function useApprovalRequests() {
  return useQuery({
    queryKey: [CACHE_KEYS.APPROVAL_HISTORY],
    queryFn: async (): Promise<ApprovalRequest[]> => {
      console.log('Fetching approval requests...');
      const requests = await LottoPrizeService.getApprovalRequests();
      console.log(`Loaded ${requests.length} approval requests`);
      return requests;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour les statistiques des approbations
export function useApprovalStats() {
  return useQuery({
    queryKey: [CACHE_KEYS.APPROVAL_HISTORY, 'stats'],
    queryFn: async (): Promise<ApprovalStats> => {
      console.log('Calculating approval stats...');
      const requests = await LottoPrizeService.getApprovalRequests();
      
      const stats: ApprovalStats = {
        total: requests.length,
        pending: requests.filter(r => r.status === 'pending').length,
        approved: requests.filter(r => r.status === 'approved').length,
        rejected: requests.filter(r => r.status === 'rejected').length
      };
      
      console.log('Approval stats calculated:', stats);
      return stats;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour récupérer une demande d'approbation spécifique
export function useApprovalRequest(requestId: string) {
  return useQuery({
    queryKey: [CACHE_KEYS.APPROVAL_HISTORY, requestId],
    queryFn: async (): Promise<ApprovalRequest | null> => {
      if (!requestId) return null;
      console.log('Fetching approval request:', requestId);
      const request = await LottoPrizeService.getApprovalRequest(requestId);
      console.log('Loaded approval request:', request?.id);
      return request;
    },
    ...CACHE_CONFIGS.DYNAMIC,
    enabled: !!requestId
  });
}