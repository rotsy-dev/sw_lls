import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Users, Calendar, MessageCircle, TrendingUp, UserCheck, Activity } from 'lucide-react';
import { getSession } from '../../lib/auth';
import { projectId } from '/utils/supabase/info';

export function AdminDashboard() {
  const [stats, setStats] = useState({
    totalMembers: 0,
    totalEvents: 0,
    totalMessages: 0,
    activeMembers: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const session = await getSession();
      if (session) {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-44548e71/admin/stats`,
          {
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
            },
          }
        );
        const data = await response.json();
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { icon: Users, label: 'Membres totaux', value: stats.totalMembers, color: 'from-[#d4af37] to-[#b8975a]', trend: '+2 ce mois' },
    { icon: UserCheck, label: 'Membres actifs', value: stats.activeMembers, color: 'from-[#b8975a] to-[#a68853]', trend: '85%' },
    { icon: Calendar, label: 'Événements', value: stats.totalEvents, color: 'from-[#a68853] to-[#94794c]', trend: '+3 prévus' },
    { icon: MessageCircle, label: 'Messages', value: stats.totalMessages, color: 'from-[#94794c] to-[#d4af37]', trend: '+45 aujourd\'hui' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#d4af37] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#9b9b9d]">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
            <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
              Tableau de bord
            </span>
          </h1>
          <p className="text-[#9b9b9d] text-lg">
            Vue d'ensemble de la communauté LLS
          </p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="group relative"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-[#d4af37]/10 to-transparent rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative bg-[#131318] border border-[#d4af37]/20 rounded-2xl p-6 hover:border-[#d4af37]/50 transition-all">
                <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-full flex items-center justify-center mb-4`}>
                  <stat.icon className="w-6 h-6 text-[#0a0a0f]" />
                </div>
                <div className="text-3xl font-bold text-[#e8e6e3] mb-1">{stat.value}</div>
                <div className="text-sm text-[#9b9b9d] mb-2">{stat.label}</div>
                <div className="text-xs text-[#d4af37] flex items-center">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  {stat.trend}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Activity Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Activity */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-[#131318] border border-[#d4af37]/20 rounded-2xl p-6"
          >
            <h3 className="text-xl font-bold text-[#e8e6e3] mb-4 flex items-center">
              <Activity className="w-5 h-5 mr-2 text-[#d4af37]" />
              Activité récente
            </h3>
            <div className="space-y-3">
              {[
                { action: 'Nouveau membre inscrit', user: 'Marie Dubois', time: 'Il y a 10 min' },
                { action: 'Événement créé', user: 'Admin', time: 'Il y a 2h' },
                { action: 'Message modéré', user: 'System', time: 'Il y a 3h' },
                { action: 'Photo ajoutée à la galerie', user: 'Thomas Martin', time: 'Hier' },
              ].map((activity, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 bg-[#1a1a20] rounded-lg hover:bg-[#1f1f28] transition-colors">
                  <div className="w-2 h-2 bg-[#d4af37] rounded-full mt-2 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[#e8e6e3] font-medium truncate">{activity.action}</p>
                    <p className="text-xs text-[#9b9b9d]">{activity.user} • {activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-[#131318] border border-[#d4af37]/20 rounded-2xl p-6"
          >
            <h3 className="text-xl font-bold text-[#e8e6e3] mb-4">Actions rapides</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Ajouter membre', icon: Users },
                { label: 'Créer événement', icon: Calendar },
                { label: 'Modérer chat', icon: MessageCircle },
                { label: 'Statistiques', icon: TrendingUp },
              ].map((action, index) => (
                <button
                  key={index}
                  className="p-4 bg-[#1a1a20] border border-[#d4af37]/20 rounded-lg hover:border-[#d4af37] hover:bg-[#1f1f28] transition-all group"
                >
                  <action.icon className="w-6 h-6 text-[#d4af37] mb-2 mx-auto" />
                  <span className="text-sm text-[#9b9b9d] group-hover:text-[#e8e6e3] transition-colors">
                    {action.label}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
