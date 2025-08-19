import React from 'react';
import { Link } from 'react-router-dom';
import BaseDashboard from '../BaseDashboard';
import { Users, Trophy, Settings, TrendingUp, Activity } from 'lucide-react';
import { useAdminDashboardStats } from '../../../hooks/cache/useDashboard';
import LoadingState from '../../../components/LoadingState';

export default function AdminDashboard() {
  const { data: stats, isLoading: loading, error } = useAdminDashboardStats();

  const quickActions = [
    {
      title: 'Gestion',
      items: [
        { 
          label: 'Gestion des utilisateurs',
          description: 'Gérer les comptes utilisateurs',
          path: '/dashboard/admin/users',
          icon: Users,
          color: 'blue'
        }
      ]
    },
    {
      title: 'Paris',
      items: [
        { 
          label: 'Lottos',
          description: 'Gérer les lottos et les tirages',
          path: '/dashboard/admin/lottos',
          icon: Trophy,
          color: 'yellow'
        }
      ]
    },
    {
      title: 'Configuration',
      items: [
        { 
          label: 'Paramètres',
          description: 'Configuration générale du site',
          path: '/dashboard/admin/site-config',
          icon: Settings,
          color: 'purple'
        }
      ]
    }
  ];

  if (loading) {
    return (
      <BaseDashboard title="Tableau de bord Administrateur">
        <LoadingState message="Chargement des statistiques..." />
      </BaseDashboard>
    );
  }

  if (error) {
    return (
      <BaseDashboard title="Tableau de bord Administrateur">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-600">Erreur lors du chargement des statistiques</p>
        </div>
        {/* Afficher les actions rapides même en cas d'erreur */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {quickActions.map((section, index) => (
            <div key={index} className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900">{section.title}</h2>
              {section.items.map((action, actionIndex) => (
                <Link
                  key={actionIndex}
                  to={action.path}
                  className="block bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-3 bg-${action.color}-100 rounded-lg`}>
                      <action.icon className={`w-5 h-5 text-${action.color}-600`} />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{action.label}</h3>
                      <p className="text-sm text-gray-600">{action.description}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </BaseDashboard>
    );
  }

  return (
    <BaseDashboard title="Tableau de bord Administrateur">
      {/* Statistiques en temps réel */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Utilisateurs actifs</p>
                <p className="text-2xl font-bold">{stats.users.active}</p>
                <p className="text-xs text-gray-500">Total: {stats.users.total}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Trophy className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Lottos actifs</p>
                <p className="text-2xl font-bold">{stats.lottos.active}</p>
                <p className="text-xs text-gray-500">Total: {stats.lottos.total}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Agents</p>
                <p className="text-2xl font-bold">{stats.users.agents}</p>
                <p className="text-xs text-gray-500">Staff: {stats.users.staff}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Activity className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Participations aujourd'hui</p>
                <p className="text-2xl font-bold">{stats.activity.todayParticipations}</p>
                <p className="text-xs text-gray-500">Cette semaine: {stats.activity.weeklyParticipations}</p>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Actions rapides */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {quickActions.map((section, index) => (
          <div key={index} className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">{section.title}</h2>
            {section.items.map((action, actionIndex) => (
              <Link
                key={actionIndex}
                to={action.path}
                className="block bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 bg-${action.color}-100 rounded-lg`}>
                    <action.icon className={`w-5 h-5 text-${action.color}-600`} />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">{action.label}</h3>
                    <p className="text-sm text-gray-600">{action.description}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </BaseDashboard>
  );
}