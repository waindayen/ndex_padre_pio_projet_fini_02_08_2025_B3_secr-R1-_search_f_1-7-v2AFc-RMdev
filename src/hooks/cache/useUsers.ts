import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { CACHE_KEYS, CACHE_CONFIGS } from '../../services/cache/cacheService';
import { UserRole } from '../../types/auth';

interface User {
  id: string;
  email: string;
  role: UserRole;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  createdAt?: string;
  status?: 'active' | 'inactive' | 'blocked';
  isBlocked?: boolean;
  isActive?: boolean;
}

interface UserStats {
  total: number;
  agents: number;
  staff: number;
  managers: number;
  active: number;
  inactive: number;
  blocked: number;
}

// Hook pour récupérer tous les utilisateurs
export function useUsers(roleFilter?: UserRole) {
  return useQuery({
    queryKey: [CACHE_KEYS.USERS, roleFilter],
    queryFn: async (): Promise<User[]> => {
      console.log('Fetching users from Firestore...');
      const usersRef = collection(db, 'users');
      
      let q;
      if (roleFilter) {
        q = query(usersRef, where('role', '==', roleFilter));
      } else {
        q = query(usersRef);
      }
      
      const querySnapshot = await getDocs(q);
      const users = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        status: doc.data().isBlocked ? 'blocked' : 
                doc.data().isActive ? 'active' : 'inactive'
      })) as User[];
      
      console.log(`Loaded ${users.length} users from Firestore`);
      return users;
    },
    ...CACHE_CONFIGS.SEMI_STATIC
  });
}

// Hook pour récupérer uniquement les agents
export function useAgents() {
  return useUsers('agentuser');
}

// Hook pour récupérer uniquement les staff
export function useStaff() {
  return useUsers('staffuser');
}

// Hook pour récupérer uniquement les managers
export function useManagers() {
  return useUsers('manageruser');
}

// Hook pour les statistiques des utilisateurs
export function useUserStats() {
  return useQuery({
    queryKey: [CACHE_KEYS.USER_STATS],
    queryFn: async (): Promise<UserStats> => {
      console.log('Calculating user stats...');
      const usersRef = collection(db, 'users');
      const querySnapshot = await getDocs(usersRef);
      
      const users = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        status: doc.data().isBlocked ? 'blocked' : 
                doc.data().isActive ? 'active' : 'inactive'
      })) as User[];
      
      const stats: UserStats = {
        total: users.length,
        agents: users.filter(u => u.role === 'agentuser').length,
        staff: users.filter(u => u.role === 'staffuser').length,
        managers: users.filter(u => u.role === 'manageruser').length,
        active: users.filter(u => u.status === 'active').length,
        inactive: users.filter(u => u.status === 'inactive').length,
        blocked: users.filter(u => u.status === 'blocked').length
      };
      
      console.log('User stats calculated:', stats);
      return stats;
    },
    ...CACHE_CONFIGS.SEMI_STATIC
  });
}