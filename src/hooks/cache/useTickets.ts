import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs, orderBy, limit, startAfter, DocumentSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { CACHE_KEYS, CACHE_CONFIGS } from '../../services/cache/cacheService';
import type { LottoParticipation } from '../../services/lotto/types';

interface TicketStats {
  totalTickets: number;
  winningTickets: number;
  losingTickets: number;
  pendingTickets: number;
  paidTickets: number;
  unpaidTickets: number;
}

interface PaginatedParticipations {
  participations: LottoParticipation[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface PaidTicket {
  id: string;
  lottoId: string;
  lottoEventName: string;
  winAmount: number;
  currency: string;
  paidAt: string;
  paidBy: string;
  payerEmail?: string;
}

// Hook pour récupérer les participations lotto
export function useLottoParticipations(userId?: string, page: number = 1, pageSize: number = 5) {
  return useQuery({
    queryKey: [CACHE_KEYS.LOTTO_PARTICIPATIONS, userId, page, pageSize],
    queryFn: async (): Promise<PaginatedParticipations> => {
      console.log('Fetching lotto participations...');
      const participationsRef = collection(db, 'lotto_participations');
      
      let q;
      if (userId) {
        q = query(
          participationsRef,
          where('userId', '==', userId),
          where('status', '!=', 'cancelled'),
          orderBy('purchaseDate', 'desc')
        );
      } else {
        q = query(
          participationsRef,
          orderBy('purchaseDate', 'desc'),
          limit(10) // Limite optimisée à 10 documents
        );
      }
      
      const snapshot = await getDocs(q);
      const participations = snapshot.docs.map(doc => ({
        ...doc.data(),
        status: doc.data().status || 'active'
      })) as LottoParticipation[];
      
      console.log(`Loaded ${participations.length} participations`);
      return participations;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour récupérer les tickets payés
export function usePaidTickets(filters?: {
  startDate?: string;
  endDate?: string;
  lottoId?: string;
  paidBy?: string;
}) {
  return useQuery({
    queryKey: [CACHE_KEYS.PAID_TICKETS, filters],
    queryFn: async (): Promise<PaidTicket[]> => {
      console.log('Fetching paid tickets...');
      const ticketsRef = collection(db, 'lotto_participations');
      
      let q = query(
        ticketsRef,
        where('paid', '==', true),
        orderBy('paidAt', 'desc'),
        limit(100)
      );
      
      const ticketsSnapshot = await getDocs(q);
      
      if (ticketsSnapshot.empty) {
        return [];
      }
      
      // Récupérer les emails des payeurs en lot
      const payerIds = [...new Set(
        ticketsSnapshot.docs
          .map(doc => doc.data().paidBy)
          .filter(Boolean)
      )];
      
      const payersData = new Map<string, string>();
      if (payerIds.length > 0) {
        const usersRef = collection(db, 'users');
        const payersQuery = query(usersRef, where('__name__', 'in', payerIds.slice(0, 10)));
        const payersSnapshot = await getDocs(payersQuery);
        payersSnapshot.forEach(doc => {
          payersData.set(doc.id, doc.data().email || '');
        });
      }
      
      const paidTickets = ticketsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          lottoId: data.lottoId || '',
          lottoEventName: data.lottoEventName || 'Lotto',
          winAmount: Number(data.winAmount) || 0,
          currency: data.currency || 'XAF',
          paidAt: data.paidAt || '',
          paidBy: data.paidBy || '',
          payerEmail: payersData.get(data.paidBy || '')
        };
      }).filter(ticket => 
        ticket.paidAt && 
        ticket.paidBy && 
        ticket.winAmount > 0
      );
      
      console.log(`Loaded ${paidTickets.length} paid tickets`);
      return paidTickets;
    },
    ...CACHE_CONFIGS.DYNAMIC
  });
}

// Hook pour les statistiques des tickets
export function useTicketStats(startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: [CACHE_KEYS.TICKET_ANALYSIS, startDate, endDate],
    queryFn: async (): Promise<TicketStats> => {
      console.log('Calculating ticket stats...');
      const participationsRef = collection(db, 'lotto_participations');
      
      let q = query(participationsRef);
      
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        q = query(q, where('purchaseDate', '>=', start.toISOString()));
      }
      
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        q = query(q, where('purchaseDate', '<=', end.toISOString()));
      }
      
      const snapshot = await getDocs(q);
      const allParticipations = snapshot.docs.map(doc => ({
      }
      )
      )
      
      const stats: TicketStats = {
        totalTickets: tickets.length,
        winningTickets: tickets.filter(t => t.isWinner).length,
        losingTickets: tickets.filter(t => t.isLost).length,
        pendingTickets: tickets.filter(t => !t.isWinner && !t.isLost).length,
        paidTickets: tickets.filter(t => t.paid).length,
        unpaidTickets: tickets.filter(t => t.isWinner && !t.paid).length
      };
      
      // Pagination côté client
      const totalCount = allParticipations.length;
      const totalPages = Math.ceil(totalCount / pageSize);
      const startIndex = (page - 1) * pageSize;
      const participations = allParticipations.slice(startIndex, startIndex + pageSize);
      
      console.log(`Loaded ${participations.length} participations (page ${page}/${totalPages})`);
      
      return {
        participations,
        totalCount,
        currentPage: page,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      };
    },
    ...CACHE_CONFIGS.DYNAMIC,
    enabled: !!startDate // Seulement si une date de début est fournie
  });
}