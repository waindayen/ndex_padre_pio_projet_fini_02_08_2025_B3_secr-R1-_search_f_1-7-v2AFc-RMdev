import { useQuery } from '@tanstack/react-query';
import { LottoService, LottoEvent } from '../../services/lotto';
import { CACHE_KEYS, CACHE_CONFIGS } from '../../services/cache/cacheService';

interface LottoStats {
  total: number;
  pending: number;
  active: number;
  completed: number;
  recurring: number;
  enabled: number;
  disabled: number;
}

// Hook pour récupérer tous les lottos
export function useLottos() {
  return useQuery({
    queryKey: [CACHE_KEYS.LOTTOS],
    queryFn: async (): Promise<LottoEvent[]> => {
      console.log('Fetching lottos from Firestore...');
      const lottos = await LottoService.getAllLottos();
      console.log(`Loaded ${lottos.length} lottos from Firestore`);
      return lottos;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour récupérer les modèles de lottos récurrents
export function useLottoTemplates() {
  return useQuery({
    queryKey: [CACHE_KEYS.LOTTO_TEMPLATES],
    queryFn: async (): Promise<LottoEvent[]> => {
      console.log('Fetching lotto templates...');
      const lottos = await LottoService.getAllLottos();
      const templates = lottos.filter(lotto => lotto.frequency !== 'once');
      console.log(`Loaded ${templates.length} lotto templates`);
      return templates;
    },
    ...CACHE_CONFIGS.SEMI_STATIC
  });
}

// Hook pour les statistiques des lottos
export function useLottoStats() {
  return useQuery({
    queryKey: [CACHE_KEYS.LOTTO_STATS],
    queryFn: async (): Promise<LottoStats> => {
      console.log('Calculating lotto stats...');
      const lottos = await LottoService.getAllLottos();
      
      const stats: LottoStats = {
        total: lottos.length,
        pending: lottos.filter(l => l.status === 'pending').length,
        active: lottos.filter(l => l.status === 'active').length,
        completed: lottos.filter(l => l.status === 'completed').length,
        recurring: lottos.filter(l => l.frequency !== 'once').length,
        enabled: lottos.filter(l => l.isEnabled !== false).length,
        disabled: lottos.filter(l => l.isEnabled === false).length
      };
      
      console.log('Lotto stats calculated:', stats);
      return stats;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour récupérer les lottos actifs uniquement
export function useActiveLottos() {
  return useQuery({
    queryKey: [CACHE_KEYS.LOTTOS, 'active'],
    queryFn: async (): Promise<LottoEvent[]> => {
      console.log('Fetching active lottos...');
      const lottos = await LottoService.getAllLottos();
      const activeLottos = lottos.filter(lotto => {
        const now = new Date();
        const startDate = new Date(lotto.startDate);
        const endDate = new Date(lotto.endDate);
        return now >= startDate && now < endDate && lotto.isEnabled !== false;
      });
      console.log(`Loaded ${activeLottos.length} active lottos`);
      return activeLottos;
    },
    ...CACHE_CONFIGS.REALTIME
  });
}

// Hook pour récupérer les lottos en attente de tirage
export function usePendingDraws() {
  return useQuery({
    queryKey: [CACHE_KEYS.LOTTOS, 'pending-draws'],
    queryFn: async (): Promise<LottoEvent[]> => {
      console.log('Fetching pending draws...');
      const lottos = await LottoService.getAllLottos();
      const pendingDraws = lottos.filter(lotto => {
        const endDate = new Date(lotto.endDate);
        return endDate < new Date() && !lotto.prizeCalculated;
      });
      console.log(`Loaded ${pendingDraws.length} pending draws`);
      return pendingDraws;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}