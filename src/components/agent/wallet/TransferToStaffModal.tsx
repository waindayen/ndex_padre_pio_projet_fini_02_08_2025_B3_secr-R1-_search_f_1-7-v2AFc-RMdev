import React, { useState, useEffect } from 'react';
import { X, Send, AlertCircle, Search, User, Check } from 'lucide-react';
import { AgentTransferService } from '../../../services/agent/transfer';
import { formatCurrency } from '../../../utils/format';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

interface Staff {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  status?: string;
  createdAt?: string;
}

interface TransferToStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBalance: number;
  agentId: string;
  onTransferComplete?: () => void;
}

export default function TransferToStaffModal({
  isOpen,
  onClose,
  currentBalance,
  agentId,
  onTransferComplete
}: TransferToStaffModalProps) {
  const [amount, setAmount] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [filteredStaff, setFilteredStaff] = useState<Staff[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingStaff, setIsLoadingStaff] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showStaffList, setShowStaffList] = useState(false);

  // Calculer les frais et le total
  const calculations = React.useMemo(() => {
    const transferAmount = parseFloat(amount) || 0;
    const feeAmount = Math.round((transferAmount * 0.02) * 100) / 100; // 2% arrondi à 2 décimales
    const totalAmount = transferAmount + feeAmount;

    return {
      transferAmount,
      feeAmount,
      totalAmount
    };
  }, [amount]);

  // Charger les staffs au montage du composant
  useEffect(() => {
    if (isOpen) {
      loadStaff();
    }
  }, [isOpen]);

  // Filtrer les staffs en fonction du terme de recherche
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredStaff([]);
      setShowStaffList(false);
      return;
    }

    const filtered = staffList.filter(staff => {
      const searchLower = searchTerm.toLowerCase();
      return (
        staff.id !== agentId && // Exclure l'agent actuel
        (staff.email.toLowerCase().includes(searchLower) ||
        (staff.firstName?.toLowerCase() || '').includes(searchLower) ||
        (staff.lastName?.toLowerCase() || '').includes(searchLower) ||
        (staff.phoneNumber || '').includes(searchLower) ||
        staff.id.toLowerCase().includes(searchLower))
      );
    });

    setFilteredStaff(filtered);
    setShowStaffList(filtered.length > 0);
  }, [searchTerm, staffList, agentId]);

  const loadStaff = async () => {
    try {
      setIsLoadingStaff(true);
      
      // Récupérer tous les staffs actifs avec leurs informations complètes
      const usersRef = collection(db, 'users');
      const q = query(
        usersRef, 
        where('role', '==', 'staffuser'),
        where('status', '==', 'active')
      );
      const querySnapshot = await getDocs(q);
      
      const staffData: Staff[] = [];
      querySnapshot.forEach((doc) => {
        const userData = doc.data();
        staffData.push({
          id: doc.id,
          email: userData.email || '',
          firstName: userData.firstName || '',
          lastName: userData.lastName || '',
          phoneNumber: userData.phoneNumber || '',
          status: userData.status || 'active',
          createdAt: userData.createdAt || ''
        });
      });
      
      // Trier par nom puis par email
      staffData.sort((a, b) => {
        const nameA = `${a.firstName || ''} ${a.lastName || ''}`.trim() || a.email;
        const nameB = `${b.firstName || ''} ${b.lastName || ''}`.trim() || b.email;
        return nameA.localeCompare(nameB);
      });
      
      setStaffList(staffData);
    } catch (err) {
      console.error('Error loading staff:', err);
      setError('Erreur lors du chargement des staffs');
    } finally {
      setIsLoadingStaff(false);
    }
  };

  const handleStaffSelect = (staff: Staff) => {
    setSelectedStaff(staff);
    setSearchTerm(getStaffDisplayName(staff));
    setShowStaffList(false);
    setError(null);
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    if (selectedStaff && value !== getStaffDisplayName(selectedStaff)) {
      setSelectedStaff(null);
    }
  };

  const getStaffDisplayName = (staff: Staff) => {
    if (staff.firstName && staff.lastName) {
      return `${staff.firstName} ${staff.lastName}`;
    }
    if (staff.firstName || staff.lastName) {
      return staff.firstName || staff.lastName;
    }
    return staff.email;
  };

  if (!isOpen) return null;

  const handleAmountChange = (value: string) => {
    if (/^\d*\.?\d*$/.test(value)) {
      setAmount(value);
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setError(null);
      setIsSubmitting(true);

      const { transferAmount, totalAmount } = calculations;

      if (isNaN(transferAmount) || transferAmount <= 0) {
        throw new Error('Montant invalide');
      }

      if (totalAmount > currentBalance) {
        throw new Error('Solde insuffisant');
      }

      if (!selectedStaff) {
        throw new Error('Veuillez sélectionner un staff');
      }

      // Effectuer le transfert en utilisant l'email du staff sélectionné
      await AgentTransferService.transferToStaffByEmail(agentId, selectedStaff.email, transferAmount);
      
      onTransferComplete?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl w-full max-w-lg">
        <div className="p-4 sm:p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Send className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
              </div>
              <h2 className="text-lg sm:text-xl font-semibold">Transférer à un staff</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              disabled={isSubmitting}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6">
          <div className="space-y-6">
            {/* Recherche de staff améliorée */}
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rechercher un staff
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Nom, email, téléphone ou ID..."
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={isSubmitting}
                />
                {isLoadingStaff && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  </div>
                )}
              </div>

              {/* Liste des staffs filtrés avec informations détaillées */}
              {showStaffList && filteredStaff.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10 max-h-80 overflow-y-auto">
                  {filteredStaff.slice(0, 15).map((staff) => (
                    <button
                      key={staff.id}
                      type="button"
                      onClick={() => handleStaffSelect(staff)}
                      className="w-full px-4 py-4 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 focus:bg-blue-50 focus:outline-none transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 flex items-center justify-center bg-purple-100 rounded-full flex-shrink-0 mt-0.5">
                          <span className="text-sm font-medium text-purple-600">
                            {staff.firstName?.[0] || staff.email[0]?.toUpperCase() || 'S'}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900 truncate">
                            {getStaffDisplayName(staff)}
                          </div>
                          <div className="text-sm text-gray-600 truncate flex items-center gap-1">
                            {staff.email}
                          </div>
                          {staff.phoneNumber && (
                            <div className="text-sm text-gray-500 truncate mt-1">
                              {staff.phoneNumber}
                            </div>
                          )}
                          <div className="text-xs text-gray-400 truncate mt-1">
                            ID: {staff.id}
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Staff
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                  {filteredStaff.length > 15 && (
                    <div className="px-4 py-3 text-sm text-gray-500 text-center border-t border-gray-100 bg-gray-50">
                      {filteredStaff.length - 15} autres staffs... Affinez votre recherche
                    </div>
                  )}
                </div>
              )}

              {/* Message si aucun staff trouvé */}
              {showStaffList && filteredStaff.length === 0 && searchTerm.trim() && !isLoadingStaff && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10 p-4 text-center text-gray-500">
                  <div className="flex flex-col items-center gap-2">
                    <User className="w-8 h-8 text-gray-400" />
                    <p>Aucun staff trouvé</p>
                    <p className="text-xs">Essayez avec un nom, email ou téléphone différent</p>
                  </div>
                </div>
              )}
            </div>

            {/* Staff sélectionné avec informations détaillées */}
            {selectedStaff && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-green-100 rounded-lg flex-shrink-0">
                    <Check className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-green-800 mb-2">
                      Staff sélectionné
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-green-600 flex-shrink-0" />
                        <span className="font-medium text-green-800">
                          {getStaffDisplayName(selectedStaff)}
                        </span>
                      </div>
                      <div className="text-sm text-green-700 truncate">
                        {selectedStaff.email}
                      </div>
                      {selectedStaff.phoneNumber && (
                        <div className="text-sm text-green-700">
                          {selectedStaff.phoneNumber}
                        </div>
                      )}
                      <div className="text-xs text-green-600 font-mono">
                        ID: {selectedStaff.id}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStaff(null);
                      setSearchTerm('');
                    }}
                    className="p-1 text-green-600 hover:bg-green-200 rounded transition-colors"
                    title="Changer de staff"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Montant à transférer */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Montant à transférer
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg"
                  placeholder="0.00"
                  required
                  disabled={isSubmitting}
                />
                <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
                  CFA
                </span>
              </div>
            </div>

            {/* Récapitulatif des frais */}
            {calculations.transferAmount > 0 && (
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <h3 className="font-medium text-gray-800 mb-2">Récapitulatif du transfert</h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Montant du transfert</span>
                    <span className="font-medium">{formatCurrency(calculations.transferAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Frais de transfert (2%)</span>
                    <span className="font-medium text-orange-600">{formatCurrency(calculations.feeAmount)}</span>
                  </div>
                  <div className="border-t border-gray-200 pt-2 flex justify-between items-center">
                    <span className="font-medium text-gray-800">Total à débiter de votre compte</span>
                    <span className="font-bold text-lg text-red-600">{formatCurrency(calculations.totalAmount)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Solde disponible */}
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex justify-between items-center">
                <span className="text-blue-800 font-medium">Votre solde disponible</span>
                <span className="font-bold text-blue-800 text-lg">
                  {formatCurrency(currentBalance)}
                </span>
              </div>
              {calculations.totalAmount > 0 && (
                <div className="mt-2 pt-2 border-t border-blue-200">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-blue-700">Solde après transfert</span>
                    <span className={`font-medium ${
                      currentBalance - calculations.totalAmount >= 0 
                        ? 'text-blue-700' 
                        : 'text-red-600'
                    }`}>
                      {formatCurrency(currentBalance - calculations.totalAmount)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Messages d'erreur */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                <p className="text-sm text-red-600">{error}</p>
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

            {/* Boutons d'action */}
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 sm:gap-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="w-full sm:w-auto px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !amount || !selectedStaff || calculations.totalAmount > currentBalance}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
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
          </div>
        </form>
      </div>
    </div>
  );
}