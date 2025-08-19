import { collection, query, where, getDocs, orderBy, limit, doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { PaginatedTransfers } from './transferTracking';

export interface TransferRecord {
  id: string;
  type: 'agent_to_staff' | 'staff_to_staff' | 'staff_to_agent';
  fromUserId: string;
  fromUserEmail: string;
  fromUserName: string;
  fromUserRole: string;
  toUserId: string;
  toUserEmail: string;
  toUserName: string;
  toUserRole: string;
  amount: number;
  feeAmount: number;
  totalAmount: number;
  currency: string;
  createdAt: string;
  status: string;
  referenceType: string;
}

export interface TransferFilters {
  searchTerm?: string;
  startDate?: string;
  endDate?: string;
  transferType?: 'all' | 'agent_to_staff' | 'staff_to_staff' | 'staff_to_agent';
  userId?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedTransfers {
  transfers: TransferRecord[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export class TransferTrackingService {
  private static userCache = new Map<string, any>();

  private static async getUserInfo(userId: string) {
    // Vérifier le cache d'abord
    if (this.userCache.has(userId)) {
      return this.userCache.get(userId);
    }

    try {
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        const userData = userSnap.data();
        this.userCache.set(userId, userData);
        return userData;
      }
      return null;
    } catch (error) {
      console.error('Error getting user info:', error);
      return null;
    }
  }

  static async getTransfers(filters: TransferFilters = {}): Promise<PaginatedTransfers> {
    try {
      const page = filters.page || 1;
      const limit = filters.limit || 5;
      const offset = (page - 1) * limit;
      
      const transfers: TransferRecord[] = [];
      
      // Requête optimisée avec limite
      const agentQuery = query(
        collection(db, 'agent_transactions'),
        orderBy('createdAt', 'desc'),
        limit(10) // Limite optimisée : 10 documents max
      );

      const staffQuery = query(
        collection(db, 'staff_transactions'),
        orderBy('createdAt', 'desc'),
        limit(10) // Limite optimisée : 10 documents max
      );

      // Exécuter les requêtes en parallèle
      const [agentSnapshot, staffSnapshot] = await Promise.all([
        getDocs(agentQuery),
        getDocs(staffQuery)
      ]);

      // Traiter les transactions d'agents
      for (const doc of agentSnapshot.docs) {
        const data = doc.data();
        
        // Filtrer côté client pour les types de référence pertinents
        if (!['staff_transfer', 'agent_transfer'].includes(data.referenceType)) continue;
        
        // Vérifier que c'est bien un transfert avec les champs requis
        if (!data.transferTo && !data.transferFrom) continue;
        
        // Appliquer les filtres de date côté client
        const createdAt = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
        if (filters.startDate && createdAt < new Date(filters.startDate)) continue;
        if (filters.endDate && createdAt > new Date(filters.endDate + 'T23:59:59')) continue;
        
        const fromUser = await this.getUserInfo(data.walletId);
        const toUser = data.transferTo ? await this.getUserInfo(data.transferTo) : null;
        
        if (fromUser && toUser) {
          const transferType = data.referenceType === 'staff_transfer' ? 'agent_to_staff' : 'agent_to_staff';
          
          transfers.push({
            id: doc.id,
            type: transferType,
            fromUserId: data.walletId,
            fromUserEmail: fromUser.email || 'Email non disponible',
            fromUserName: `${fromUser.firstName || ''} ${fromUser.lastName || ''}`.trim() || 'Agent',
            fromUserRole: 'Agent',
            toUserId: data.transferTo,
            toUserEmail: toUser.email || 'Email non disponible',
            toUserName: `${toUser.firstName || ''} ${toUser.lastName || ''}`.trim() || 'Staff',
            toUserRole: 'Staff',
            amount: data.transferAmount || data.amount,
            feeAmount: data.feeAmount || 0,
            totalAmount: data.amount,
            currency: data.currency || 'XAF',
            createdAt: createdAt.toISOString(),
            status: data.status,
            referenceType: data.referenceType
          });
        }
      }

      // Traiter les transactions de staff
      for (const doc of staffSnapshot.docs) {
        const data = doc.data();
        
        // Filtrer côté client pour les types de référence pertinents
        if (!['transfer', 'agent_transfer'].includes(data.referenceType)) continue;
        
        // Vérifier que c'est bien un transfert avec les champs requis
        if (!data.transferTo && !data.transferFrom) continue;
        
        // Appliquer les filtres de date côté client
        const createdAt = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
        if (filters.startDate && createdAt < new Date(filters.startDate)) continue;
        if (filters.endDate && createdAt > new Date(filters.endDate + 'T23:59:59')) continue;
        
        const fromUser = await this.getUserInfo(data.walletId);
        const toUser = data.transferTo ? await this.getUserInfo(data.transferTo) : 
                       data.transferFrom ? await this.getUserInfo(data.transferFrom) : null;
        
        if (fromUser && toUser) {
          // Déterminer le type de transfert basé sur les rôles
          const isToAgent = toUser.role === 'agentuser';
          const transferType = isToAgent ? 'staff_to_agent' : 'staff_to_staff';
          
          transfers.push({
            id: doc.id,
            type: transferType,
            fromUserId: data.walletId,
            fromUserEmail: fromUser.email || 'Email non disponible',
            fromUserName: `${fromUser.firstName || ''} ${fromUser.lastName || ''}`.trim() || 'Staff',
            fromUserRole: 'Staff',
            toUserId: data.transferTo || data.transferFrom,
            toUserEmail: toUser.email || 'Email non disponible',
            toUserName: `${toUser.firstName || ''} ${toUser.lastName || ''}`.trim() || (isToAgent ? 'Agent' : 'Staff'),
            toUserRole: isToAgent ? 'Agent' : 'Staff',
            amount: data.transferAmount || data.amount,
            feeAmount: data.feeAmount || 0,
            totalAmount: data.amount,
            currency: data.currency || 'XAF',
            createdAt: createdAt.toISOString(),
            status: data.status,
            referenceType: data.referenceType
          });
        }
      }

      // Trier par date décroissante
      const sortedTransfers = transfers.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      // Appliquer les filtres finaux
      const filteredTransfers = this.applyFilters(sortedTransfers, filters);
      
      // Calculer la pagination
      const totalCount = filteredTransfers.length;
      const totalPages = Math.ceil(totalCount / limit);
      const paginatedTransfers = filteredTransfers.slice(offset, offset + limit);
      
      return {
        transfers: paginatedTransfers,
        totalCount,
        currentPage: page,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      };
      
    } catch (error) {
      console.error('Error fetching transfers:', error);
      throw error;
    }
  }

  static applyFilters(transfers: TransferRecord[], filters: TransferFilters): TransferRecord[] {
    return transfers.filter(transfer => {
      // Filtre de recherche
      if (filters.searchTerm) {
        const searchLower = filters.searchTerm.toLowerCase();
        const matchesSearch = (
          transfer.fromUserEmail.toLowerCase().includes(searchLower) ||
          transfer.fromUserName.toLowerCase().includes(searchLower) ||
          transfer.toUserEmail.toLowerCase().includes(searchLower) ||
          transfer.toUserName.toLowerCase().includes(searchLower) ||
          transfer.amount.toString().includes(searchLower) ||
          transfer.id.toLowerCase().includes(searchLower)
        );
        if (!matchesSearch) return false;
      }

      // Filtre de type
      if (filters.transferType && filters.transferType !== 'all') {
        if (transfer.type !== filters.transferType) return false;
      }

      return true;
    });
  }

  static async getTransfersByUser(userId: string): Promise<TransferRecord[]> {
    const result = await this.getTransfers({ userId, limit: 100 });
    return result.transfers;
  }

  static async getTransferStats(filters: TransferFilters = {}): Promise<{
    total: number;
    agentToStaff: number;
    staffToStaff: number;
    staffToAgent: number;
    totalAmount: number;
    totalFees: number;
  }> {
    try {
      // Pour les stats, récupérer tous les transferts
      const result = await this.getTransfers({ ...filters, limit: 1000 });
      const transfers = result.transfers;
      
      return {
        total: transfers.length,
        agentToStaff: transfers.filter(t => t.type === 'agent_to_staff').length,
        staffToStaff: transfers.filter(t => t.type === 'staff_to_staff').length,
        staffToAgent: transfers.filter(t => t.type === 'staff_to_agent').length,
        totalAmount: transfers.reduce((sum, t) => sum + t.amount, 0),
        totalFees: transfers.reduce((sum, t) => sum + t.feeAmount, 0)
      };
    } catch (error) {
      console.error('Error getting transfer stats:', error);
      throw new Error('Erreur lors du calcul des statistiques');
    }
  }

  static clearCache(): void {
    this.userCache.clear();
  }
}