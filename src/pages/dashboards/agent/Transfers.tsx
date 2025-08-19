import React, { useState } from 'react';
import { Send, Search, Calendar, AlertCircle, User, X, ChevronLeft, ChevronRight } from 'lucide-react';
import BaseDashboard from '../BaseDashboard';
import { useAgentWallet } from '../../../hooks/useAgentWallet';
import LoadingState from '../../../components/LoadingState';
import { formatCurrency } from '../../../utils/format';

export default function Transfers() {
  const { wallet, transactions, loading, error } = useAgentWallet();
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferAmount, setTransferAmount] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const transfersPerPage = 5; // 5 transferts par page (limite Firestore: 10 docs)

  // Filtrer uniquement les transactions de transfert
  const allTransferTransactions = transactions.filter(t => 
    t.referenceType === 'staff_transfer' &&
    (!searchTerm || (t.transferTo && t.transferTo.includes(searchTerm)) || (t.transferFrom && t.transferFrom.includes(searchTerm))) &&
    (!dateFilter || t.createdAt.startsWith(dateFilter))
  );
  
  // Pagination
  const totalPages = Math.ceil(allTransferTransactions.length / transfersPerPage);
  const startIndex = (currentPage - 1) * transfersPerPage;
  const transferTransactions = allTransferTransactions.slice(startIndex, startIndex + transfersPerPage);
  
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };
  
  // Réinitialiser la page lors du changement de filtres
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, dateFilter]);

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!wallet) return;
    
    try {
      setIsTransferring(true);
      setTransferError(null);
      
      const amount = parseFloat(transferAmount);
      if (isNaN(amount) || amount <= 0) {
        throw new Error('Montant invalide');
      }
      
      if (!staffEmail.trim()) {
        throw new Error('Email du staff requis');
      }
      
      const feeAmount = amount * 0.02;
      const totalAmount = amount + feeAmount;
      
      if (totalAmount > wallet.balance) {
        throw new Error('Solde insuffisant');
      }
      
      // Importer dynamiquement le service de transfert
      const { AgentTransferService } = await import('../../../services/agent/transfer');
      await AgentTransferService.transferToStaffByEmail(wallet.id, staffEmail.trim(), amount);
      
      // Réinitialiser le formulaire
      setTransferAmount('');
      setStaffEmail('');
      setShowTransferModal(false);
      
      // Recharger la page
      window.location.reload();
    } catch (err) {
      setTransferError(err instanceof Error ? err.message : 'Erreur lors du transfert');
    } finally {
      setIsTransferring(false);
    }
  };

  if (loading) {
    return (
      <BaseDashboard title="Transferts">
        <LoadingState message="Chargement des transferts..." />
      </BaseDashboard>
    );
  }

  if (!wallet) {
    return (
      <BaseDashboard title="Transferts">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-700">
          Votre portefeuille n'est pas encore activé. Veuillez contacter l'administrateur.
        </div>
      </BaseDashboard>
    );
  }

  return (
    <BaseDashboard title="Transferts">
      <div className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            {error}
          </div>
        )}

        {/* En-tête avec solde et bouton de transfert */}
        <div className="bg-white rounded-lg shadow-sm p-4 md:p-6">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Solde disponible</p>
              <p className="text-2xl font-bold">{formatCurrency(wallet.balance)}</p>
            </div>
            <div className="w-full md:w-auto">
              <button
                onClick={() => {
                  console.log('Bouton cliqué');
                  setShowTransferModal(true);
                }}
                className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Send className="w-5 h-5" />
                <span>Transférer à un staff</span>
              </button>
            </div>
          </div>
        </div>

        {/* Informations de pagination */}
        {allTransferTransactions.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="text-sm text-gray-600">
                Affichage de {Math.min(startIndex + 1, allTransferTransactions.length)} à {Math.min(startIndex + transfersPerPage, allTransferTransactions.length)} sur {allTransferTransactions.length} transferts
              </div>
              
              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  
                  <span className="px-3 py-2 text-sm font-medium">
                    Page {currentPage} sur {totalPages}
                  </span>
                  
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Filtres */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Rechercher par ID..."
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

        {/* Liste des transferts - Vue mobile */}
        <div className="md:hidden space-y-4">
          {transferTransactions.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-6 text-center">
              <div className="text-gray-500 mb-2">Aucun transfert trouvé</div>
              {allTransferTransactions.length > 0 && (
                <div className="text-sm text-gray-400">
                  {allTransferTransactions.length} transferts au total - Essayez de changer de page
                </div>
              )}
            </div>
          ) : (
            transferTransactions.map((transaction) => (
              <div key={transaction.id} className="bg-white rounded-lg shadow-sm p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {new Date(transaction.createdAt).toLocaleDateString('fr-FR')}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(transaction.createdAt).toLocaleTimeString('fr-FR')}
                    </div>
                  </div>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    transaction.type === 'credit' 
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {transaction.type === 'credit' ? 'Reçu' : 'Envoyé'}
                  </span>
                </div>

                <div className="mb-3">
                  <div className="text-sm text-gray-900">
                    {transaction.type === 'credit' ? (
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <User className="w-4 h-4 text-gray-500" />
                          <span className="font-medium">Reçu de:</span>
                        </div>
                        <div className="ml-6 text-sm text-gray-500">
                          ID: {transaction.transferFrom}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <User className="w-4 h-4 text-gray-500" />
                          <span className="font-medium">Envoyé vers:</span>
                        </div>
                        <div className="ml-6 text-sm text-gray-500">
                          ID: {transaction.transferTo}
                        </div>
                        {transaction.transferAmount && transaction.feeAmount && (
                          <div className="ml-6 text-xs text-gray-400 mt-1">
                            Montant: {formatCurrency(transaction.transferAmount)} + Frais: {formatCurrency(transaction.feeAmount)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-between items-end">
                  <div className="text-xs text-gray-500">
                    {transaction.status === 'completed' ? 'Terminé' : 'En cours'}
                  </div>
                  <div className={`text-base font-medium ${
                    transaction.type === 'credit' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {transaction.type === 'credit' ? '+' : '-'}
                    {formatCurrency(transaction.amount)}
                  </div>
                </div>
              </div>
            ))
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Détails</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {transferTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center">
                      <div className="text-gray-500 mb-2">Aucun transfert trouvé</div>
                      {allTransferTransactions.length > 0 && (
                        <div className="text-sm text-gray-400">
                          {allTransferTransactions.length} transferts au total - Essayez de changer de page
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  transferTransactions.map((transaction) => (
                    <tr key={transaction.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {new Date(transaction.createdAt).toLocaleDateString('fr-FR')}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(transaction.createdAt).toLocaleTimeString('fr-FR')}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          transaction.type === 'credit' 
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {transaction.type === 'credit' ? 'Reçu' : 'Envoyé'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {transaction.type === 'credit' ? (
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <User className="w-4 h-4 text-gray-500" />
                                <span className="font-medium text-gray-700">Reçu de:</span>
                              </div>
                              <div className="ml-6 text-sm text-gray-500">
                                ID: {transaction.transferFrom}
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <User className="w-4 h-4 text-gray-500" />
                                <span className="font-medium text-gray-700">Envoyé vers:</span>
                              </div>
                              <div className="ml-6 text-sm text-gray-500">
                                ID: {transaction.transferTo}
                              </div>
                              {transaction.transferAmount && transaction.feeAmount && (
                                <div className="ml-6 text-xs text-gray-400 mt-1">
                                  Montant: {formatCurrency(transaction.transferAmount)} + Frais: {formatCurrency(transaction.feeAmount)}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className={`text-sm font-medium ${
                          transaction.type === 'credit' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {transaction.type === 'credit' ? '+' : '-'}
                          {formatCurrency(transaction.amount)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {transaction.status === 'completed' ? 'Terminé' : 'En cours'}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal de transfert simple */}
        {showTransferModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Send className="w-5 h-5 text-blue-600" />
                    </div>
                    <h2 className="text-lg sm:text-xl font-semibold">Transférer à un staff</h2>
                  </div>
                  <button
                    onClick={() => setShowTransferModal(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <form onSubmit={handleTransferSubmit} className="p-4 sm:p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email du staff
                  </label>
                  <input
                    type="email"
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="email@exemple.com"
                    required
                    disabled={isTransferring}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Montant à transférer
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={transferAmount}
                      onChange={(e) => setTransferAmount(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                      required
                      disabled={isTransferring}
                    />
                    <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
                      CFA
                    </span>
                  </div>
                </div>

                {/* Calcul des frais */}
                {transferAmount && parseFloat(transferAmount) > 0 && (
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <h3 className="font-medium text-gray-800 mb-2">Récapitulatif du transfert</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Montant du transfert</span>
                        <span className="font-medium">{formatCurrency(parseFloat(transferAmount))}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Frais de transfert (2%)</span>
                        <span className="font-medium text-orange-600">{formatCurrency(parseFloat(transferAmount) * 0.02)}</span>
                      </div>
                      <div className="border-t border-gray-200 pt-2 flex justify-between items-center">
                        <span className="font-medium text-gray-800">Total à débiter de votre compte</span>
                        <span className="font-bold text-lg text-red-600">{formatCurrency(parseFloat(transferAmount) * 1.02)}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-blue-800 font-medium">Votre solde disponible</span>
                    <span className="font-bold text-blue-800 text-lg">
                      {formatCurrency(wallet?.balance || 0)}
                    </span>
                  </div>
                  {transferAmount && parseFloat(transferAmount) > 0 && (
                    <div className="mt-2 pt-2 border-t border-blue-200">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-blue-700">Solde après transfert</span>
                        <span className={`font-medium ${
                          (wallet?.balance || 0) - (parseFloat(transferAmount) * 1.02) >= 0 
                            ? 'text-blue-700' 
                            : 'text-red-600'
                        }`}>
                          {formatCurrency((wallet?.balance || 0) - (parseFloat(transferAmount) * 1.02))}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {transferError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                    <p className="text-sm text-red-600">{transferError}</p>
                  </div>
                )}

                {/* Informations importantes */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-yellow-800">
                      <p className="font-medium mb-1">Important :</p>
                      <ul className="space-y-1 text-xs">
                        <li>• Le staff recevra le montant exact transféré</li>
                        <li>• Les frais de 2% seront déduits de votre compte</li>
                        <li>• Cette opération est irréversible</li>
                        <li>• Le staff recevra une commission sur les frais</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => setShowTransferModal(false)}
                    disabled={isTransferring}
                    className="w-full sm:w-auto px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isTransferring || !transferAmount || !staffEmail}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isTransferring ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                        <span>Transfert en cours...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        <span>Transférer</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </BaseDashboard>
  );
}