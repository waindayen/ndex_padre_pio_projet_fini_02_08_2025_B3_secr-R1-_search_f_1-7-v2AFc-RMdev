import React, { useState } from 'react';
import { Search, Calendar, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import BaseDashboard from '../BaseDashboard';
import LoadingState from '../../../components/LoadingState';
import ParticipantsList from '../../../components/staff/ParticipantsList';
import { useLottoParticipants } from '../../../hooks/useLottoParticipants';

export default function LottoParticipants() {
  const [currentPage, setCurrentPage] = useState(1);
  const { participants, paginationInfo, loading, error: queryError } = useLottoParticipants(currentPage);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= (paginationInfo?.totalPages || 1)) {
      setCurrentPage(newPage);
    }
  };

  React.useEffect(() => {
    if (queryError) {
      setError('Erreur lors du chargement des participants');
    }
  }, [queryError]);

  if (loading) {
    return (
      <BaseDashboard title="Participants aux Lottos">
        <LoadingState message="Chargement des participants..." />
      </BaseDashboard>
    );
  }

  return (
    <BaseDashboard title="Participants aux Lottos">
      <div className="mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Rechercher un participant..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div className="w-full md:w-48">
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Informations de pagination */}
      {paginationInfo && paginationInfo.totalCount > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="text-sm text-gray-600">
              Affichage de {Math.min((paginationInfo.currentPage - 1) * 5 + 1, paginationInfo.totalCount)} à {Math.min(paginationInfo.currentPage * 5, paginationInfo.totalCount)} sur {paginationInfo.totalCount} participants
            </div>
            
            {paginationInfo.totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={!paginationInfo.hasPreviousPage}
                  className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                
                <span className="px-3 py-2 text-sm font-medium">
                  Page {paginationInfo.currentPage} sur {paginationInfo.totalPages}
                </span>
                
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={!paginationInfo.hasNextPage}
                  className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <p className="text-red-600">{error}</p>
        </div>
      )}

      <ParticipantsList 
        searchTerm={searchTerm}
        dateFilter={dateFilter}
        page={currentPage}
      />
    </BaseDashboard>
  );
}