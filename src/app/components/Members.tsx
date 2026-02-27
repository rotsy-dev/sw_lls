import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Users, Search, MessageSquare, Crown, Shield, Calendar } from 'lucide-react';
import { supabase, getCurrentUser } from '../lib/auth';
import { useNavigate } from 'react-router';

interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
  joined_at: string;
  events_attended: number;
  avatar_url: string | null;
  avatar_initials: string | null;
  avatar_color: string | null;
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function getRoleLabel(role: string) {
  switch (role) {
    case 'admin': return 'Admin';
    case 'founder': return 'Fondateur';
    default: return 'Membre';
  }
}

function getRoleIcon(role: string) {
  switch (role) {
    case 'admin': return <Shield className="w-4 h-4" />;
    case 'founder': return <Crown className="w-4 h-4" />;
    default: return <Users className="w-4 h-4" />;
  }
}

export function Members() {
  const [members, setMembers] = useState<Member[]>([]);
  const [filtered, setFiltered] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    init();
  }, []);

  useEffect(() => {
    const q = search.trim().toLowerCase();
    setFiltered(
      q
        ? members.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.email.toLowerCase().includes(q) ||
            m.role.toLowerCase().includes(q)
        )
        : members
    );
  }, [search, members]);

  const init = async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);
    await loadMembers();
  };

  const loadMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      setMembers(data || []);
      setFiltered(data || []);
    } catch (error) {
      console.error('Erreur chargement membres:', error);
    } finally {
      setLoading(false);
    }
  };

  const startPrivateChat = async (otherUserId: string) => {
    try {
      // Vérifier si une conversation existe déjà
      const { data: existing } = await supabase
        .from('private_conversations')
        .select('id')
        .or(`and(user1_id.eq.${user?.id},user2_id.eq.${otherUserId}),and(user1_id.eq.${otherUserId},user2_id.eq.${user?.id})`)
        .maybeSingle();

      if (existing) {
        navigate(`/app/chat/private/${existing.id}`);
        return;
      }

      // Créer nouvelle conversation
      const { data, error } = await supabase
        .from('private_conversations')
        .insert([{
          user1_id: user?.id,
          user2_id: otherUserId
        }])
        .select()
        .single();

      if (error) throw error;
      navigate(`/app/chat/private/${data.id}`);
    } catch (error) {
      console.error('Erreur création conversation:', error);
      alert('Erreur lors de la création de la conversation');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-4 lg:p-8 bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#d4af37] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#9b9b9d]">Chargement des membres...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 lg:p-8 bg-[#0a0a0f]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center">
              <Users className="w-8 h-8 text-[#0a0a0f]" />
            </div>
            <div>
              <h1 className="text-4xl font-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
                <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
                  Membres du Cercle
                </span>
              </h1>
              <p className="text-[#9b9b9d] text-lg">
                {members.length} membre{members.length > 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#131318] border border-[#d4af37]/20 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <Users className="w-5 h-5 text-[#d4af37]" />
                <span className="text-2xl font-bold text-[#d4af37]">{members.length}</span>
              </div>
              <p className="text-sm text-[#9b9b9d]">Membres totaux</p>
            </div>

            <div className="bg-[#131318] border border-[#d4af37]/20 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <Shield className="w-5 h-5 text-[#d4af37]" />
                <span className="text-2xl font-bold text-[#d4af37]">
                  {members.filter(m => m.role === 'admin').length}
                </span>
              </div>
              <p className="text-sm text-[#9b9b9d]">Administrateurs</p>
            </div>

            <div className="bg-[#131318] border border-[#d4af37]/20 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <Crown className="w-5 h-5 text-[#d4af37]" />
                <span className="text-2xl font-bold text-[#d4af37]">
                  {members.filter(m => m.role === 'founder').length}
                </span>
              </div>
              <p className="text-sm text-[#9b9b9d]">Fondateurs</p>
            </div>
          </div>
        </motion.div>

        {/* Search */}
        <div className="relative mb-8">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9b9b9d]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un membre par nom, email ou rôle..."
            className="w-full pl-11 pr-4 py-3 bg-[#131318] border border-[#d4af37]/20 rounded-lg focus:border-[#d4af37] focus:outline-none focus:ring-2 focus:ring-[#d4af37]/20 transition-all text-[#e8e6e3]"
          />
        </div>

        {/* Members Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((member, index) => (
            <motion.div
              key={member.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-[#131318] border border-[#d4af37]/20 rounded-xl p-5 hover:border-[#d4af37]/50 transition-all group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center text-[#0a0a0f] font-bold text-lg"
                    style={!member.avatar_url ? { background: member.avatar_color || '#d4af37' } : undefined}
                  >
                    {member.avatar_url ? (
                      <img src={member.avatar_url} alt={member.name} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      member.avatar_initials || getInitials(member.name)
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-[#e8e6e3]">{member.name}</h3>
                    <p className="text-xs text-[#9b9b9d]">{member.email}</p>
                  </div>
                </div>
                <span
                  className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${member.role === 'admin' || member.role === 'founder'
                      ? 'bg-[#d4af37]/20 text-[#d4af37] border border-[#d4af37]/30'
                      : 'bg-[#1a1a20] text-[#9b9b9d] border border-[#d4af37]/10'
                    }`}
                >
                  {getRoleIcon(member.role)}
                  {getRoleLabel(member.role)}
                </span>
              </div>

              <div className="space-y-2 mb-4 text-sm">
                <div className="flex items-center text-[#9b9b9d]">
                  <Calendar className="w-4 h-4 mr-2 text-[#d4af37]" />
                  <span>Membre depuis {new Date(member.joined_at).toLocaleDateString('fr-FR', {
                    month: 'long',
                    year: 'numeric'
                  })}</span>
                </div>
                <div className="flex items-center text-[#9b9b9d]">
                  <Users className="w-4 h-4 mr-2 text-[#d4af37]" />
                  <span>{member.events_attended || 0} événement{member.events_attended > 1 ? 's' : ''}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-3 border-t border-[#d4af37]/10">
                <button
                  onClick={() => startPrivateChat(member.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-[#1a1a20] text-[#d4af37] rounded-lg hover:bg-[#1f1f28] transition-colors text-sm"
                  title="Envoyer un message privé"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Message</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Empty state */}
        {filtered.length === 0 && (
          <div className="text-center py-16">
            <Users className="w-16 h-16 text-[#d4af37]/30 mx-auto mb-4" />
            <p className="text-[#9b9b9d] text-lg">
              {search ? `Aucun membre trouvé pour "${search}"` : 'Aucun membre'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}