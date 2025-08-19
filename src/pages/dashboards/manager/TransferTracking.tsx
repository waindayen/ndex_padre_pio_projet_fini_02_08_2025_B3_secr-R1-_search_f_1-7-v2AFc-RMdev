import React, { useState, useEffect } from 'react';
import { Search, Calendar, Filter, Download, Send, User, ArrowRight, ArrowLeft, Receipt, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import BaseDashboard from '../BaseDashboard';
import { TransferRecord, PaginatedTransfers } from '../../../services/manager/transferTracking';
import { formatCurrency } from '../../../utils/format';
import LoadingState from '../../../components/LoadingState';
import TransferReceiptModal from '../../../components/manager/transfer/TransferReceiptModal';
import TransferTrackingNav from '../../../components/manager/transfer/TransferTrackingNav';
import { useTransferTracking } from '../../../hooks/cache/useHistory';

export default function TransferTracking() {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState({
    startDate: '',
    endDate: ''
  });
  const [typeFilter, setTypeFilter] = useState<'all' | 'agent_to_staff' | 'staff_to_staff' | 'staff_to_agent'>('all');
  const [selectedTransfer, setSelectedTransfer] = useState<TransferRecord | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationData, setPaginationData] = useState<PaginatedTransfers | null>(null);

  // Construire les filtres pour la requête
  const filters = React.useMemo(() => ({
    searchTerm,
    startDate: dateFilter.startDate,
    endDate: dateFilter.endDate,
    transferType: typeFilter,
    page: currentPage,
    limit: 5
  }), [searchTerm, dateFilter, typeFilter, currentPage]);
  
  const { 
    data: transferData, 
    isLoading: loading, 
    error: queryError,
    refetch
  } = useTransferTracking(filters);
  
  const [error, setError] = useState<string | null>(null);
  
  // Mettre à jour les données de pagination
  useEffect(() => {
    if (transferData) {
      setPaginationData(transferData);
    }
  }, [transferData]);
  
  // Réinitialiser la page lors du changement de filtres
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, dateFilter, typeFilter]);
  
  const transfers = paginationData?.transfers || [];
  
  // Gérer les erreurs de requête
  useEffect(() => {
    if (queryError) {
      setError('Erreur lors du chargement des transferts');
    }
  }, [queryError]);

  const handleShowReceipt = (transfer: TransferRecord) => {
    setSelectedTransfer(transfer);
    setShowReceiptModal(true);
  };

  const exportToCSV = () => {
    if (!paginationData) return;
    
    const headers = [
      'Date',
      'Type',
      'Expéditeur',
      'Email Expéditeur',
      'Destinataire', 
      'Email Destinataire',
      'Montant',
      'Frais',
      'Total',
      'Devise',
      'Statut'
    ];
    
    const rows = transfers.map(transfer => [
      new Date(transfer.createdAt).toLocaleString('fr-FR'),
      transfer.type === 'agent_to_staff' ? 'Agent → Staff' :
      transfer.type === 'staff_to_staff' ? 'Staff → Staff' : 'Staff → Agent',
      transfer.fromUserName,
      transfer.fromUserEmail,
      transfer.toUserName,
      transfer.toUserEmail,
      transfer.amount.toString(),
      transfer.feeAmount.toString(),
      transfer.totalAmount.toString(),
      transfer.currency,
      transfer.status
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `transferts-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };
  
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= (paginationData?.totalPages || 1)) {
      setCurrentPage(newPage);
    }
  };

  const getTransferTypeLabel = (type: string) => {
    switch (type) {
      case 'agent_to_staff':
        return { label: 'Agent → Staff', color: 'bg-blue-100 text-blue-800' };
      case 'staff_to_staff':
        return { label: 'Staff → Staff', color: 'bg-purple-100 text-purple-800' };
      case 'staff_to_agent':
        return { label: 'Staff → Agent', color: 'bg-green-100 text-green-800' };
      default:
        return { label: 'Inconnu', color: 'bg-gray-100 text-gray-800' };
    }
  };

  if (loading) {
    return (
      <BaseDashboard title="Traçabilité des Transferts">
        <LoadingState message="Chargement des transferts..." />
      </BaseDashboard>
    );
  }

  return (
    <BaseDashboard title="Traçabilité des Transferts">
      <TransferTrackingNav />
      
      <div className="space-y-6">
        {/* Filtres */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4">Filtres de recherche</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Recherche textuelle */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Nom, prénom, email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                onKeyDown={(e) => e.key === 'Enter' && loadTransfers()}
              />
            </div>

            {/* Date de début */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="date"
                value={dateFilter.startDate}
                onChange={(e) => setDateFilter(prev => ({ ...prev, startDate: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Date de début"
              />
            </div>

            {/* Date de fin */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="date"
                value={dateFilter.endDate}
                onChange={(e) => setDateFilter(prev => ({ ...prev, endDate: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Date de fin"
              />
            </div>

            {/* Type de transfert */}
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none"
              >
                <option value="all">Tous les types</option>
                <option value="agent_to_staff">Agent → Staff</option>
                <option value="staff_to_staff">Staff → Staff</option>
                <option value="staff_to_agent">Staff → Agent</option>
              </select>
            </div>
          </div>

          <div className="flex justify-between items-center mt-4">
            <div className="flex gap-2">
              <button
                onClick={() => refetch()}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Recherche...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Rechercher</span>
                  </>
                )}
              </button>
              
              <button
                onClick={() => {
                  setSearchTerm('');
                  setDateFilter({ startDate: '', endDate: '' });
                  setTypeFilter('all');
                  setCurrentPage(1);
                }}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Réinitialiser
              </button>
            </div>
            
            <button
              onClick={exportToCSV}
              disabled={!paginationData || transfers.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <Download className="w-5 h-5" />
              Exporter CSV
            </button>
          </div>
        </div>

        {/* Informations de pagination */}
        {paginationData && (
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="text-sm text-gray-600">
                Affichage de {Math.min((currentPage - 1) * 5 + 1, paginationData.totalCount)} à {Math.min(currentPage * 5, paginationData.totalCount)} sur {paginationData.totalCount} transferts
              </div>
              
              {paginationData.totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={!paginationData.hasPreviousPage}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  
                  <span className="px-3 py-2 text-sm font-medium">
                    Page {currentPage} sur {paginationData.totalPages}
                  </span>
                  
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={!paginationData.hasNextPage}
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
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Liste des transferts - Vue mobile */}
        <div className="md:hidden space-y-4">
          {transfers.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-6 text-center">
              <div className="text-gray-500 mb-2">Aucun transfert trouvé</div>
              {paginationData && paginationData.totalCount > 0 && (
                <div className="text-sm text-gray-400">
                  {paginationData.totalCount} transferts au total - Essayez de changer de page ou ajuster les filtres
                </div>
              )}
            </div>
          ) : (
            transfers.map((transfer) => {
              const typeInfo = getTransferTypeLabel(transfer.type);
              return (
                <div key={transfer.id} className="bg-white rounded-lg shadow-sm p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {new Date(transfer.createdAt).toLocaleDateString('fr-FR')}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(transfer.createdAt).toLocaleTimeString('fr-FR')}
                      </div>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${typeInfo.color}`}>
                      {typeInfo.label}
                    </span>
                  </div>

                  <div className="space-y-2 mb-3">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-500" />
                      <span className="text-sm">
                        <span className="font-medium">{transfer.fromUserName}</span>
                        <span className="text-gray-500"> ({transfer.fromUserEmail})</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 ml-6">
                      <ArrowRight className="w-4 h-4 text-gray-400" />
                      <span className="text-sm">
                        <span className="font-medium">{transfer.toUserName}</span>
                        <span className="text-gray-500"> ({transfer.toUserEmail})</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="text-sm">
                      <div className="font-medium text-gray-900">
                        {formatCurrency(transfer.amount)}
                      </div>
                      {transfer.feeAmount > 0 && (
                        <div className="text-xs text-gray-500">
                          Frais: {formatCurrency(transfer.feeAmount)}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => handleShowReceipt(transfer)}
                      className="flex items-center gap-1 px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                    >
                      <Receipt className="w-4 h-4" />
                      Reçu
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Liste des transferts - Vue desktop */}
        <div className="hidden md:block bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expéditeur</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Destinataire</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Montant</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Frais</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Statut</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {transfers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8 text-center">
                      <div className="text-gray-500 mb-2">Aucun transfert trouvé</div>
                      {paginationData && paginationData.totalCount > 0 && (
                        <div className="text-sm text-gray-400">
                          {paginationData.totalCount} transferts au total - Essayez de changer de page ou ajuster les filtres
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  transfers.map((transfer) => {
                    const typeInfo = getTransferTypeLabel(transfer.type);
                    return (
                      <tr key={transfer.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div>
                            {new Date(transfer.createdAt).toLocaleDateString('fr-FR')}
                          </div>
                          <div className="text-xs text-gray-500">
                            {new Date(transfer.createdAt).toLocaleTimeString('fr-FR')}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${typeInfo.color}`}>
                            {typeInfo.label}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">
                            <div className="font-medium text-gray-900">{transfer.fromUserName}</div>
                            <div className="text-gray-500">{transfer.fromUserEmail}</div>
                            <div className="text-xs text-gray-400">{transfer.fromUserRole}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">
                            <div className="font-medium text-gray-900">{transfer.toUserName}</div>
                            <div className="text-gray-500">{transfer.toUserEmail}</div>
                            <div className="text-xs text-gray-400">{transfer.toUserRole}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                          {formatCurrency(transfer.amount)}
                        </td>
                        <td className="px-6 py-4 text-right text-sm text-gray-500">
                          {transfer.feeAmount > 0 ? formatCurrency(transfer.feeAmount) : '-'}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            transfer.status === 'completed' 
                              ? 'bg-green-100 text-green-800'
                              : transfer.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {transfer.status === 'completed' ? 'Terminé' :
                             transfer.status === 'pending' ? 'En cours' : 'Échoué'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleShowReceipt(transfer)}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                          >
                            <Receipt className="w-4 h-4" />
                            Reçu
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal de reçu */}
      {selectedTransfer && showReceiptModal && (
        <TransferReceiptModal
          isOpen={showReceiptModal}
          onClose={() => {
            setShowReceiptModal(false);
            setSelectedTransfer(null);
          }}
          transfer={selectedTransfer}
        />
      )}
    </BaseDashboard>
  );
}