import React, { useState, useEffect } from 'react';
import { Calendar, Search, Download, TrendingUp, TrendingDown, Filter, AlertCircle, CheckCircle, XCircle, BarChart, Info, Clock } from 'lucide-react';
import BaseDashboard from '../BaseDashboard';
import { collection, query, where, getDocs, orderBy, limit, startAfter, DocumentSnapshot } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { formatCurrency } from '../../../utils/format';
import LoadingState from '../../../components/LoadingState';
import { useAuth } from '../../../contexts/AuthContext';
import { doc, getDoc } from 'firebase/firestore';

interface TicketAnalysisProps {}

interface TicketData {
  id: string;
  lottoId: string;
  lottoEventName: string;
  isWinner: boolean;
  isLost: boolean;
  winAmount: number;
  ticketPrice: number;
  currency: string;
  purchaseDate: string;
  paid: boolean;
  paidAt?: string;
}

interface AnalysisResult {
  totalTickets: number;
  winningTickets: number;
  losingTickets: number;
  pendingTickets: number;
  totalRevenue: number;
  totalPayout: number;
  unpaidWinnings: number;
  netProfit: number;
  potentialNetProfit: number;
  profitMargin: number;
  totalAgentCommissions: number;
}

export default function TicketAnalysis({}: TicketAnalysisProps) {
  const { currentUser } = useAuth();
  
  // Calculer les dates par défaut (début de l'année en cours)
  const getCurrentYearStart = () => {
    const now = new Date();
    return new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
  };
  
  const getWeekStart = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Lundi
    return new Date(now.setDate(diff)).toISOString().split('T')[0];
  };
  
  const getMonthStart = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  };
  
  const [startDate, setStartDate] = useState<string>(getCurrentYearStart());
  const [endDate, setEndDate] = useState<string>('');
  const [quickFilter, setQuickFilter] = useState<'custom' | 'week' | 'month' | 'year'>('year');
  const [ticketType, setTicketType] = useState<'all' | 'winning' | 'losing'>('all');
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<TicketData[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [canAccessAnalysis, setCanAccessAnalysis] = useState(true);
  const [checkingAccess, setCheckingAccess] = useState(true);

  useEffect(() => {
    // Vérifier si l'utilisateur a accès à l'analyse des tickets
    const checkAccess = async () => {
      if (!currentUser) {
        setCheckingAccess(false);
        return;
      }
      
      try {
        const userRef = doc(db, 'users', currentUser.uid);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
          const userData = userSnap.data();
          // Si canAccessTicketAnalysis est explicitement false, bloquer l'accès
          if (userData.canAccessTicketAnalysis === false) {
            setCanAccessAnalysis(false);
          } else {
            setCanAccessAnalysis(true);
          }
        }
      } catch (err) {
        console.error('Error checking ticket analysis access:', err);
        // Par défaut, autoriser l'accès en cas d'erreur
        setCanAccessAnalysis(true);
      } finally {
        setCheckingAccess(false);
      }
    };
    
    checkAccess();
  }, [currentUser]);

  // Gérer les filtres rapides
  const handleQuickFilter = (filter: 'week' | 'month' | 'year') => {
    setQuickFilter(filter);
    const now = new Date();
    
    switch (filter) {
      case 'week':
        setStartDate(getWeekStart());
        setEndDate(now.toISOString().split('T')[0]);
        break;
      case 'month':
        setStartDate(getMonthStart());
        setEndDate(now.toISOString().split('T')[0]);
        break;
      case 'year':
        setStartDate(getCurrentYearStart());
        setEndDate(now.toISOString().split('T')[0]);
        break;
    }
  };
  
  const handleCustomFilter = () => {
    setQuickFilter('custom');
  };

  const fetchTickets = async () => {
    if (!startDate) {
      setError('Veuillez sélectionner une date de début');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setTickets([]);
      setAnalysis(null);

      // Convertir les dates en objets Date
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      
      const end = endDate ? new Date(endDate) : new Date(startDate);
      end.setHours(23, 59, 59, 999);


      // Créer la requête Firestore
      const ticketsRef = collection(db, 'lotto_participations');
      const q = query(
        ticketsRef,
        where('purchaseDate', '>=', start.toISOString()),
        where('purchaseDate', '<=', end.toISOString()),
        orderBy('purchaseDate', 'desc')
      );

      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        setTickets([]);
        setAnalysis({
          totalTickets: 0,
          winningTickets: 0,
          losingTickets: 0,
          pendingTickets: 0,
          totalRevenue: 0,
          totalPayout: 0,
          unpaidWinnings: 0,
          netProfit: 0,
          potentialNetProfit: 0,
          profitMargin: 0,
          totalAgentCommissions: 0
        });
        return;
      }

      // Traiter les résultats
      const ticketsData: TicketData[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        ticketsData.push({
          id: doc.id,
          lottoId: data.lottoId || '',
          lottoEventName: data.lottoEventName || 'Lotto',
          isWinner: data.isWinner || false,
          isLost: data.isLost || false,
          winAmount: data.winAmount || 0,
          ticketPrice: data.ticketPrice || 0,
          currency: data.currency || 'XAF',
          purchaseDate: data.purchaseDate || '',
          paid: data.paid || false,
          paidAt: data.paidAt || null
        });
      });


      setTickets(ticketsData);
      
      // Analyser les résultats
      await analyzeTickets(ticketsData, start, end);
    } catch (err) {
      console.error('Error fetching tickets:', err);
      setError('Erreur lors du chargement des tickets. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };


  const analyzeTickets = async (ticketsData: TicketData[], start: Date, end: Date) => {
    try {
      // Récupérer le total réel des portefeuilles de commission des agents
      const commissionWalletsRef = collection(db, 'agent_commission_wallets');
      const commissionWalletsSnapshot = await getDocs(commissionWalletsRef);
      
      let totalAgentCommissions = 0;
      commissionWalletsSnapshot.forEach((doc) => {
        const walletData = doc.data();
        totalAgentCommissions += walletData.balance || 0;
      });

      // Calculer les statistiques
      const totalTickets = ticketsData.length;
      const winningTickets = ticketsData.filter(t => t.isWinner).length;
      const losingTickets = ticketsData.filter(t => t.isLost).length;
      const pendingTickets = totalTickets - winningTickets - losingTickets;
      
      const totalRevenue = ticketsData.reduce((sum, t) => sum + t.ticketPrice, 0);
      const totalPayout = ticketsData.filter(t => t.paid).reduce((sum, t) => sum + t.winAmount, 0);
      const unpaidWinnings = ticketsData.filter(t => t.isWinner && !t.paid).reduce((sum, t) => sum + t.winAmount, 0);
      
      const netProfit = totalRevenue - totalPayout;
      const potentialNetProfit = totalRevenue - (totalPayout + unpaidWinnings);
      const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
      
      setAnalysis({
        totalTickets,
        winningTickets,
        losingTickets,
        pendingTickets,
        totalRevenue,
        totalPayout,
        unpaidWinnings,
        netProfit,
        potentialNetProfit,
        profitMargin,
        totalAgentCommissions
      });
    } catch (err) {
      console.error('Error analyzing tickets:', err);
    }
  };

  // Filtrer les tickets selon les critères
  useEffect(() => {
    let filtered = tickets;

    // Filtrer par terme de recherche
    if (searchTerm) {
      filtered = filtered.filter(ticket =>
        ticket.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.lottoId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.lottoEventName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filtrer par type de ticket
    if (ticketType !== 'all') {
      if (ticketType === 'winning') {
        filtered = filtered.filter(ticket => ticket.isWinner);
      } else if (ticketType === 'losing') {
        filtered = filtered.filter(ticket => ticket.isLost);
      }
    }

    setFilteredTickets(filtered);
  }, [tickets, searchTerm, ticketType]);

  const exportToCSV = () => {
    try {
      const headers = [
        'ID Ticket',
        'Lotto',
        'Événement',
        'Date d\'achat',
        'Prix du ticket',
        'Statut',
        'Montant gagné',
        'Payé',
        'Date de paiement'
      ];
      
      const rows = filteredTickets.map(ticket => [
        ticket.id,
        ticket.lottoId,
        ticket.lottoEventName,
        new Date(ticket.purchaseDate).toLocaleString('fr-FR'),
        formatCurrency(ticket.ticketPrice, ticket.currency),
        ticket.isWinner ? 'Gagnant' : ticket.isLost ? 'Perdant' : 'En attente',
        ticket.winAmount ? formatCurrency(ticket.winAmount, ticket.currency) : '0',
        ticket.paid ? 'Oui' : 'Non',
        ticket.paidAt ? new Date(ticket.paidAt).toLocaleString('fr-FR') : ''
      ]);
      
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `analyse_tickets_${startDate}_${endDate || 'aujourd_hui'}.csv`;
      link.click();
    } catch (err) {
      console.error('Error exporting CSV:', err);
      setError('Erreur lors de l\'export CSV');
    }
  };

  if (checkingAccess) {
    return (
      <BaseDashboard>
        <div className="flex items-center justify-center min-h-[400px]">
          <LoadingState message="Vérification des permissions..." />
        </div>
      </BaseDashboard>
    );
  }

  if (!canAccessAnalysis) {
    return (
      <BaseDashboard>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Accès non autorisé
            </h2>
            <p className="text-gray-600">
              Vous n'avez pas les permissions nécessaires pour accéder à l'analyse des tickets.
            </p>
          </div>
        </div>
      </BaseDashboard>
    );
  }

  return (
    <BaseDashboard>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Analyse des Tickets</h1>
        </div>

        <div className="space-y-6">
          {/* Filtres rapides */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">Filtres rapides</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <button
                onClick={() => handleQuickFilter('week')}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  quickFilter === 'week'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="text-center">
                  <Clock className="w-6 h-6 mx-auto mb-2" />
                  <div className="font-medium">Cette semaine</div>
                </div>
              </button>
              
              <button
                onClick={() => handleQuickFilter('month')}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  quickFilter === 'month'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="text-center">
                  <Calendar className="w-6 h-6 mx-auto mb-2" />
                  <div className="font-medium">Ce mois</div>
                </div>
              </button>
              
              <button
                onClick={() => handleQuickFilter('year')}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  quickFilter === 'year'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="text-center">
                  <BarChart className="w-6 h-6 mx-auto mb-2" />
                  <div className="font-medium">Cette année</div>
                </div>
              </button>
              
              <button
                onClick={handleCustomFilter}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  quickFilter === 'custom'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="text-center">
                  <Filter className="w-6 h-6 mx-auto mb-2" />
                  <div className="font-medium">Personnalisé</div>
                </div>
              </button>
            </div>
          </div>

          {/* Filtres de dates */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">Période d'analyse</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date de début *
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date de fin (optionnel)
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={fetchTickets}
                  disabled={loading || !startDate}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Analyse en cours...</span>
                    </>
                  ) : (
                    <>
                      <BarChart className="w-5 h-5" />
                      <span>Analyser</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2 mb-6">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {analysis && (
          <div className="space-y-6">
            {/* Filtres et recherche */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-6">
                <div className="flex flex-col md:flex-row gap-4 flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Rechercher par ID, lotto..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full md:w-64"
                    />
                  </div>
                  <select
                    value={ticketType}
                    onChange={(e) => setTicketType(e.target.value as 'all' | 'winning' | 'losing')}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">Tous les tickets</option>
                    <option value="winning">Tickets gagnants</option>
                    <option value="losing">Tickets perdants</option>
                  </select>
                </div>
                <button
                  onClick={exportToCSV}
                  disabled={!analysis || filteredTickets.length === 0}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  Exporter CSV
                </button>
              </div>

              {/* Statistiques d'analyse */}
              {analysis && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-blue-600">Total Tickets</p>
                        <p className="text-2xl font-bold text-blue-900">{analysis.totalTickets.toLocaleString()}</p>
                      </div>
                      <BarChart className="w-8 h-8 text-blue-600" />
                    </div>
                  </div>

                  <div className="bg-green-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-green-600">Tickets Gagnants</p>
                        <p className="text-2xl font-bold text-green-900">{analysis.winningTickets.toLocaleString()}</p>
                        <p className="text-xs text-green-600">
                          {analysis.totalTickets > 0 ? ((analysis.winningTickets / analysis.totalTickets) * 100).toFixed(1) : 0}%
                        </p>
                      </div>
                      <CheckCircle className="w-8 h-8 text-green-600" />
                    </div>
                  </div>

                  <div className="bg-red-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-red-600">Tickets Perdants</p>
                        <p className="text-2xl font-bold text-red-900">{analysis.losingTickets.toLocaleString()}</p>
                        <p className="text-xs text-red-600">
                          {analysis.totalTickets > 0 ? ((analysis.losingTickets / analysis.totalTickets) * 100).toFixed(1) : 0}%
                        </p>
                      </div>
                      <XCircle className="w-8 h-8 text-red-600" />
                    </div>
                  </div>

                  <div className="bg-yellow-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-yellow-600">En Attente</p>
                        <p className="text-2xl font-bold text-yellow-900">{analysis.pendingTickets.toLocaleString()}</p>
                        <p className="text-xs text-yellow-600">
                          {analysis.totalTickets > 0 ? ((analysis.pendingTickets / analysis.totalTickets) * 100).toFixed(1) : 0}%
                        </p>
                      </div>
                      <Clock className="w-8 h-8 text-yellow-600" />
                    </div>
                  </div>
                </div>
              )}

              {/* Analyse financière */}
              {analysis && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="bg-indigo-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-indigo-600">Revenus Totaux</p>
                        <p className="text-xl font-bold text-indigo-900">
                          {formatCurrency(analysis.totalRevenue, 'XAF')}
                        </p>
                      </div>
                      <TrendingUp className="w-8 h-8 text-indigo-600" />
                    </div>
                  </div>

                  <div className="bg-purple-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-purple-600">Gains Payés</p>
                        <p className="text-xl font-bold text-purple-900">
                          {formatCurrency(analysis.totalPayout, 'XAF')}
                        </p>
                      </div>
                      <TrendingDown className="w-8 h-8 text-purple-600" />
                    </div>
                  </div>

                  <div className="bg-orange-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-orange-600">Gains Non Payés</p>
                        <p className="text-xl font-bold text-orange-900">
                          {formatCurrency(analysis.unpaidWinnings, 'XAF')}
                        </p>
                      </div>
                      <AlertCircle className="w-8 h-8 text-orange-600" />
                    </div>
                  </div>

                  <div className={`rounded-lg p-4 ${analysis.netProfit >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className={`text-sm font-medium ${analysis.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          Profit Net Actuel
                        </p>
                        <p className={`text-xl font-bold ${analysis.netProfit >= 0 ? 'text-green-900' : 'text-red-900'}`}>
                          {formatCurrency(analysis.netProfit, 'XAF')}
                        </p>
                        <p className={`text-xs ${analysis.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          Marge: {analysis.profitMargin.toFixed(1)}%
                        </p>
                      </div>
                      {analysis.netProfit >= 0 ? (
                        <TrendingUp className="w-8 h-8 text-green-600" />
                      ) : (
                        <TrendingDown className="w-8 h-8 text-red-600" />
                      )}
                    </div>
                  </div>

                  <div className={`rounded-lg p-4 ${analysis.potentialNetProfit >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className={`text-sm font-medium ${analysis.potentialNetProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          Profit Net Potentiel
                        </p>
                        <p className={`text-xl font-bold ${analysis.potentialNetProfit >= 0 ? 'text-green-900' : 'text-red-900'}`}>
                          {formatCurrency(analysis.potentialNetProfit, 'XAF')}
                        </p>
                        <p className="text-xs text-gray-500">Après paiement de tous les gains</p>
                      </div>
                      <Info className="w-8 h-8 text-gray-600" />
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Commissions Agents</p>
                        <p className="text-xl font-bold text-gray-900">
                          {formatCurrency(analysis.totalAgentCommissions, 'XAF')}
                        </p>
                        <p className="text-xs text-gray-500">Estimation 2%</p>
                      </div>
                      <BarChart className="w-8 h-8 text-gray-600" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </BaseDashboard>
  );
}