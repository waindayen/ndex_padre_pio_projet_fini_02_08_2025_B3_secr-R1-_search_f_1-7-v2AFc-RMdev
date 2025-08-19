import { useQuery } from '@tanstack/react-query';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { CACHE_KEYS, CACHE_CONFIGS } from '../../services/cache/cacheService';
import { LottoService } from '../../services/lotto';
import { AgentWalletService } from '../../services/agent/wallet';

interface DashboardStats {
  users: {
    total: number;
    agents: number;
    staff: number;
    managers: number;
    active: number;
  };
  lottos: {
    total: number;
    active: number;
    completed: number;
    pending: number;
  };
  wallets: {
    totalAgents: number;
    totalStaff: number;
  };
  activity: {
    todayParticipations: number;
    weeklyParticipations: number;
    monthlyParticipations: number;
  };
}

// Hook pour les statistiques du dashboard admin
export function useAdminDashboardStats() {
  return useQuery({
    queryKey: [CACHE_KEYS.DASHBOARD_STATS, 'admin'],
    queryFn: async (): Promise<DashboardStats> => {
      console.log('Calculating admin dashboard stats...');
      
      // Récupérer les statistiques utilisateurs
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(usersRef);
      const users = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Récupérer les statistiques lottos
      const lottos = await LottoService.getAllLottos();
      
      // Récupérer les statistiques des portefeuilles (comptage uniquement)
      const [agentWallets, staffWallets] = await Promise.all([
        AgentWalletService.getAllAgentWalletsBasic(),
        StaffWalletService.getAllStaffWallets()
      ]);
      
      // Calculer les participations récentes
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      const participationsRef = collection(db, 'lotto_participations');
      const [todaySnap, weekSnap, monthSnap] = await Promise.all([
        getDocs(query(participationsRef, where('purchaseDate', '>=', today.toISOString()))),
        getDocs(query(participationsRef, where('purchaseDate', '>=', weekAgo.toISOString()))),
        getDocs(query(participationsRef, where('purchaseDate', '>=', monthAgo.toISOString())))
      ]);
      
      const stats: DashboardStats = {
        users: {
          total: users.length,
          agents: users.filter(u => u.role === 'agentuser').length,
          staff: users.filter(u => u.role === 'staffuser').length,
          managers: users.filter(u => u.role === 'manageruser').length,
          active: users.filter(u => u.status === 'active').length
        },
        lottos: {
          total: lottos.length,
          active: lottos.filter(l => l.status === 'active').length,
          completed: lottos.filter(l => l.status === 'completed').length,
          pending: lottos.filter(l => l.status === 'pending').length
        },
        wallets: {
          totalAgents: agentWallets.length,
          totalStaff: staffWallets.length
        },
        activity: {
          todayParticipations: todaySnap.size,
          weeklyParticipations: weekSnap.size,
          monthlyParticipations: monthSnap.size
        }
      };
      
      console.log('Admin dashboard stats calculated:', stats);
      return stats;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour les statistiques du dashboard manager
export function useManagerDashboardStats() {
  return useQuery({
    queryKey: [CACHE_KEYS.DASHBOARD_STATS, 'manager'],
    queryFn: async (): Promise<Partial<DashboardStats>> => {
      console.log('Calculating manager dashboard stats...');
      
      // Récupérer uniquement les agents et staff
      const usersRef = collection(db, 'users');
      const agentsQuery = query(usersRef, where('role', '==', 'agentuser'), where('status', '==', 'active'));
      const agentsSnapshot = await getDocs(agentsQuery);
      
      // Récupérer les portefeuilles pour calculer la performance
      const walletsRef = collection(db, 'agent_wallets');
      const walletsSnapshot = await getDocs(walletsRef);
      
      let totalBalance = 0;
      walletsSnapshot.forEach(doc => {
        totalBalance += doc.data().balance || 0;
      });
      
      const avgPerformance = walletsSnapshot.size > 0 
        ? Math.min(Math.round((totalBalance / walletsSnapshot.size) / 100), 100) 
        : 0;
      
      const stats = {
        users: {
          agents: agentsSnapshot.size,
          active: agentsSnapshot.size
        },
        performance: {
          average: avgPerformance,
          growth: '+2.5%' // Valeur fixe pour l'exemple
        }
      };
      
      console.log('Manager dashboard stats calculated:', stats);
      return stats;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour les statistiques du dashboard agent
export function useAgentDashboardStats(agentId: string) {
  return useQuery({
    queryKey: [CACHE_KEYS.DASHBOARD_STATS, 'agent', agentId],
    queryFn: async (): Promise<{
      todayTickets: number;
      weeklyTickets: number;
      monthlyTickets: number;
      totalWinnings: number;
    }> => {
      console.log('Calculating agent dashboard stats...');
      
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      const participationsRef = collection(db, 'lotto_participations');
      const [todaySnap, weekSnap, monthSnap] = await Promise.all([
        getDocs(query(
          participationsRef, 
          where('userId', '==', agentId),
          where('purchaseDate', '>=', today.toISOString())
        )),
        getDocs(query(
          participationsRef, 
          where('userId', '==', agentId),
          where('purchaseDate', '>=', weekAgo.toISOString())
        )),
        getDocs(query(
          participationsRef, 
          where('userId', '==', agentId),
          where('purchaseDate', '>=', monthAgo.toISOString())
        ))
      ]);
      
      // Calculer les gains totaux
      const allTicketsSnap = await getDocs(query(
        participationsRef,
        where('userId', '==', agentId),
        where('isWinner', '==', true)
      ));
      
      let totalWinnings = 0;
      allTicketsSnap.forEach(doc => {
        totalWinnings += doc.data().winAmount || 0;
      });
      
      const stats = {
        todayTickets: todaySnap.size,
        weeklyTickets: weekSnap.size,
        monthlyTickets: monthSnap.size,
        totalWinnings
      };
      
      console.log('Agent dashboard stats calculated:', stats);
      return stats;
    },
    ...CACHE_CONFIGS.REALTIME,
    enabled: !!agentId
  });
}