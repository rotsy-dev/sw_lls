import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, Image, Users, TrendingUp, Award, Clock } from 'lucide-react';
import { getCurrentUser } from '../../lib/auth';
import { getSession } from '../../lib/auth';
import { projectId, publicAnonKey } from '/utils/supabase/info';

export function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState({
    eventsAttended: 0,
    upcomingEvents: 1,
    totalPhotos: 250,
    memberSince: '',
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const currentUser = await getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
      
      // Load additional user data
      const session = await getSession();
      if (session) {
        try {
          const response = await fetch(
            `https://${projectId}.supabase.co/functions/v1/make-server-44548e71/user/profile`,
            {
              headers: {
                'Authorization': `Bearer ${session.access_token}`,
              },
            }
          );
          const data = await response.json();
          if (data.user) {
            setStats({
              eventsAttended: data.user.eventsAttended || 0,
              upcomingEvents: 1,
              totalPhotos: 250,
              memberSince: data.user.joinDate ? new Date(data.user.joinDate).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : 'Récemment',
            });
          }
        } catch (error) {
          console.error('Error loading profile:', error);
        }
      }
    }
  };

  return (
    <div className="min-h-screen p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
            <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
              Bienvenue, {user?.name}
            </span>
          </h1>
          <p className="text-[#9b9b9d] text-lg">
            Découvrez les dernières activités du cercle
          </p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { icon: Calendar, label: 'Événements participés', value: stats.eventsAttended, color: 'from-[#d4af37] to-[#b8975a]' },
            { icon: Clock, label: 'Prochains événements', value: stats.upcomingEvents, color: 'from-[#b8975a] to-[#a68853]' },
            { icon: Image, label: 'Photos partagées', value: stats.totalPhotos, color: 'from-[#a68853] to-[#94794c]' },
            { icon: Award, label: 'Membre depuis', value: stats.memberSince, color: 'from-[#94794c] to-[#d4af37]' },
          ].map((stat, index) => (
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
                <div className="text-3xl font-bold text-[#e8e6e3] mb-1">
                  {typeof stat.value === 'number' ? stat.value : stat.value}
                </div>
                <div className="text-sm text-[#9b9b9d]">{stat.label}</div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Upcoming Event Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-[#131318] border border-[#d4af37]/20 rounded-2xl p-8 mb-8 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#d4af37]/10 to-transparent rounded-full blur-3xl" />
          <div className="relative">
            <div className="flex items-center space-x-2 mb-4">
              <Calendar className="w-5 h-5 text-[#d4af37]" />
              <span className="text-sm font-medium text-[#d4af37] uppercase tracking-wider">Prochain événement</span>
            </div>
            <h3 className="text-2xl font-bold text-[#e8e6e3] mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
              Randonnée dans les Alpes
            </h3>
            <p className="text-[#9b9b9d] mb-4">
              Une aventure de deux jours à travers les sentiers alpins, avec hébergement en refuge de montagne.
            </p>
            <div className="flex flex-wrap gap-4 text-sm text-[#9b9b9d]">
              <div className="flex items-center">
                <Calendar className="w-4 h-4 mr-2 text-[#d4af37]" />
                <span>Mai 2026</span>
              </div>
              <div className="flex items-center">
                <Users className="w-4 h-4 mr-2 text-[#d4af37]" />
                <span>8 participants confirmés</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Activity Feed */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-[#131318] border border-[#d4af37]/20 rounded-2xl p-8"
        >
          <h3 className="text-xl font-bold text-[#e8e6e3] mb-6 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 text-[#d4af37]" />
            Activité récente
          </h3>
          <div className="space-y-4">
            {[
              { action: 'Nouvelle galerie ajoutée', time: 'Il y a 2 heures', type: 'gallery' },
              { action: 'Message dans le chat de groupe', time: 'Il y a 5 heures', type: 'chat' },
              { action: 'Nouvel événement planifié', time: 'Hier', type: 'event' },
            ].map((activity, index) => (
              <div key={index} className="flex items-center space-x-4 p-3 bg-[#1a1a20] rounded-lg hover:bg-[#1f1f28] transition-colors">
                <div className="w-2 h-2 bg-[#d4af37] rounded-full" />
                <div className="flex-1">
                  <p className="text-[#e8e6e3]">{activity.action}</p>
                  <p className="text-xs text-[#9b9b9d]">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
