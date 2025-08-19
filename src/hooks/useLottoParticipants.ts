import { useState, useEffect } from 'react';
import React from 'react';
import { LottoService } from '../services/lotto';
import { useAuth } from '../contexts/AuthContext';
import type { LottoParticipation } from '../services/lotto/types';
import { useLottoParticipations as useCachedParticipations } from './cache/useTickets';

export function useLottoParticipants(page: number = 1) {
  const { currentUser } = useAuth();
  const { data: paginatedData, isLoading: loading, error: queryError } = useCachedParticipations(undefined, page, 5);
  const [error, setError] = useState<string | null>(null);
  
  const participants = paginatedData?.participations || [];
  const paginationInfo = paginatedData ? {
    totalCount: paginatedData.totalCount,
    currentPage: paginatedData.currentPage,
    totalPages: paginatedData.totalPages,
    hasNextPage: paginatedData.hasNextPage,
    hasPreviousPage: paginatedData.hasPreviousPage
  } : null;

  React.useEffect(() => {
    if (queryError) {
      setError('Erreur lors du chargement des participants');
    }
  }, [queryError]);

  const cancelParticipation = async (participationId: string, cancelledBy: string) => {
    if (!currentUser && !cancelledBy) {
      throw new Error('Utilisateur non connecté');
    }

    try {
      setError(null);
      await LottoService.cancelParticipation(participationId, cancelledBy || currentUser!.uid);
      // Invalider le cache après annulation
      const { CacheInvalidation } = await import('../utils/cacheInvalidation');
      CacheInvalidation.afterLottoParticipation();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur lors de l\'annulation du ticket';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  return { 
    participants, 
    paginationInfo,
    loading, 
    error,
    cancelParticipation,
    refreshParticipants: () => {
      // Invalider le cache pour forcer un rechargement
      const { CacheInvalidation } = import('../utils/cacheInvalidation');
      CacheInvalidation.then(module => module.CacheInvalidation.afterLottoParticipation());
    }
  };
}