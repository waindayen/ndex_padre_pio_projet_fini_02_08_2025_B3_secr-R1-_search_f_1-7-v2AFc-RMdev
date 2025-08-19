import { useQuery } from '@tanstack/react-query';
import { AgentWalletService } from '../../services/agent/wallet';
import { StaffWalletService } from '../../services/staff/wallet';
import { CACHE_KEYS, CACHE_CONFIGS } from '../../services/cache/cacheService';
import type { AgentWalletWithUserInfo } from '../../services/agent/types';
import type { StaffWallet } from '../../services/staff/types';

interface WalletStats {
  totalAgents: number;
  totalStaff: number;
  totalAgentBalance: number;
  totalStaffBalance: number;
  totalCommissions: number;
}

// Hook pour récupérer les portefeuilles agents (sans soldes)
export function useAgentWallets() {
  return useQuery({
    queryKey: [CACHE_KEYS.AGENT_WALLETS],
    queryFn: async (): Promise<AgentWalletWithUserInfo[]> => {
      console.log('Fetching agent wallets (basic info only)...');
      const wallets = await AgentWalletService.getAllAgentWallets();
      console.log(`Loaded ${wallets.length} agent wallets`);
      return wallets;
    },
    ...CACHE_CONFIGS.SEMI_STATIC
  });
}

// Hook pour récupérer les portefeuilles staff (sans soldes)
export function useStaffWallets() {
  return useQuery({
    queryKey: [CACHE_KEYS.STAFF_WALLETS],
    queryFn: async (): Promise<StaffWallet[]> => {
      console.log('Fetching staff wallets (basic info only)...');
      const wallets = await StaffWalletService.getAllStaffWallets();
      console.log(`Loaded ${wallets.length} staff wallets`);
      return wallets;
    },
    ...CACHE_CONFIGS.SEMI_STATIC
  });
}

// Hook pour les statistiques des portefeuilles (optionnel, pour les dashboards)
export function useWalletStats() {
  return useQuery({
    queryKey: [CACHE_KEYS.WALLET_STATS],
    queryFn: async (): Promise<WalletStats> => {
      console.log('Calculating wallet stats...');
      
      const [agentWallets, staffWallets] = await Promise.all([
        AgentWalletService.getAllAgentWalletsBasic(),
        StaffWalletService.getAllStaffWallets()
      ]);
      
      const stats: WalletStats = {
        totalAgents: agentWallets.length,
        totalStaff: staffWallets.length,
        totalAgentBalance: agentWallets.reduce((sum, w) => sum + (w.balance || 0), 0),
        totalStaffBalance: staffWallets.reduce((sum, w) => sum + (w.balance || 0), 0),
        totalCommissions: 0 // Calculé séparément si nécessaire
      };
      
      console.log('Wallet stats calculated:', stats);
      return stats;
    },
    ...CACHE_CONFIGS.DYNAMIC,
    enabled: false // Désactivé par défaut, à activer manuellement si nécessaire
  });
}