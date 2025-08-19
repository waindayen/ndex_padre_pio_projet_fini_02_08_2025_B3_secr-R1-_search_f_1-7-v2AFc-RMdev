import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import BaseDashboard from '../BaseDashboard';
import { Users, BarChart, Settings, TrendingUp, Wallet, AlertCircle, Search } from 'lucide-react';
import LoadingState from '../../../components/LoadingState';
import { useManagerDashboardStats } from '../../../hooks/cache/useDashboard';

export default function ManagerDashboard() {
  const { data: stats, isLoading: loading, error } = useManagerDashboardStats();

  const quickActions = [
    {
      title: 'Gestion',
      items: [
        { 
          label: 'Gestion des Utilisateurs',
          description: 'Gérer les utilisateurs du système',
          path: '/dashboard/manager/users',
          icon: Users,
          color: 'blue'
        },
        { 
          label: 'Analyse des Tickets',
          description: 'Analyser les tickets gagnants et perdants',
          path: '/dashboard/manager/ticket-analysis',
          icon: Search,
          color: 'green'
        }
      ]
    },
    {
      title: 'Finances',
      items: [
        { 
          label: 'Portefeuilles Agents',
          description: 'Gérer les portefeuilles des agents',
          path: '/dashboard/manager/agent-wallets',
          icon: Wallet,
          color: 'yellow'
        }
      ]
    },
    {
      title: 'Configuration',
      items: [
        { 
          label: 'Paramètres',
          description: 'Configurer les préférences',
          path: '/dashboard/manager/settings',
          icon: Settings,
          color: 'purple'
        }
      ]
    }
  ];

  if (loading) {
    return (
      <BaseDashboard title="Tableau de bord Manager">
        <LoadingState message="Chargement des statistiques..." />
      </BaseDashboard>
    );
  }

  if (error) {
    return (
      <BaseDashboard title="Tableau de bord Manager">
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
    <BaseDashboard title="Tableau de bord Manager">
      {/* Statistiques */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-sm font-medium text-green-600">
                +2%
              </span>
            </div>
            <p className="text-2xl font-bold text-gray-900 mb-1">{stats.users?.agents || 0}</p>
            <p className="text-sm text-gray-600">Agents actifs</p>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <span className="text-sm font-medium text-green-600">
                {stats.performance?.growth || '+5.2%'}
              </span>
            </div>
            <p className="text-2xl font-bold text-gray-900 mb-1">{stats.performance?.average || 0}%</p>
            <p className="text-sm text-gray-600">Performance moyenne</p>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-purple-100 rounded-lg">
                <BarChart className="w-6 h-6 text-purple-600" />
              </div>
              <span className="text-sm font-medium text-green-600">
                +3.1%
              </span>
            </div>
            <p className="text-2xl font-bold text-gray-900 mb-1">85%</p>
            <p className="text-sm text-gray-600">Objectifs atteints</p>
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