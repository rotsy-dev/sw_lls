import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import {
  MessageCircle,
  Trash2,
  Pin,
  PinOff,
  AlertTriangle,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  UserX,
  Ban,
  Flag,
  Loader2,
  MoreVertical,
  Calendar,
  Users
} from 'lucide-react';
import { supabase, getCurrentUser, User } from '../../lib/auth';

interface ChatMessage {
  id: string;
  user_id: string;
  user_name: string;
  content: string | null;
  image_url: string | null;
  is_pinned: boolean;
  sortie_id: string | null;
  created_at: string;
  reactions?: Reaction[];
}

interface Reaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  join_date: string;
}

export function AdminChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'pinned' | 'reported'>('all');
  const [selectedMessage, setSelectedMessage] = useState<ChatMessage | null>(null);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalMessages: 0,
    totalUsers: 0,
    pinnedMessages: 0,
    reportedMessages: 0
  });
  const navigate = useNavigate();

  useEffect(() => {
    checkUser();
    loadData();
    subscribeToMessages();
  }, []);

  const checkUser = async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);

    if (currentUser && currentUser.role !== 'admin') {
      navigate('/app/chat');
    }
  };

  const loadData = async () => {
    try {
      await Promise.all([
        loadMessages(),
        loadUsers(),
        loadStats()
      ]);
    } catch (error) {
      console.error('Erreur chargement données:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async () => {
    const { data, error } = await supabase
      .from('messages')
      .select(`
        *,
        reactions (*)
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    setMessages(data || []);
  };

  const loadUsers = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('name');

    if (error) throw error;
    setUsers(data || []);
  };

  const loadStats = async () => {
    // Total messages
    const { count: totalMessages } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true });

    // Pinned messages
    const { count: pinnedMessages } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('is_pinned', true);

    setStats({
      totalMessages: totalMessages || 0,
      totalUsers: users.length,
      pinnedMessages: pinnedMessages || 0,
      reportedMessages: 0 // À implémenter avec une table de signalements
    });
  };

  const subscribeToMessages = () => {
    const subscription = supabase
      .channel('admin_messages')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => {
          loadMessages();
          loadStats();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reactions' },
        () => {
          loadMessages();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const handlePinMessage = async (messageId: string, pin: boolean) => {
    setActionLoading(messageId);
    try {
      const { error } = await supabase
        .from('messages')
        .update({ is_pinned: pin })
        .eq('id', messageId);

      if (error) throw error;
      await loadMessages();
    } catch (error) {
      console.error('Erreur épinglage:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm('Supprimer ce message définitivement ?')) return;

    setActionLoading(messageId);
    try {
      // Supprimer d'abord les réactions
      await supabase
        .from('reactions')
        .delete()
        .eq('message_id', messageId);

      // Puis le message
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);

      if (error) throw error;
      await loadMessages();
      setShowMessageModal(false);
    } catch (error) {
      console.error('Erreur suppression:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleBanUser = async (userId: string) => {
    if (!confirm('Bannir cet utilisateur ? Il ne pourra plus envoyer de messages.')) return;

    try {
      // Mettre à jour le rôle de l'utilisateur
      const { error } = await supabase
        .from('profiles')
        .update({ role: 'banned' })
        .eq('id', userId);

      if (error) throw error;

      // Mettre à jour auth metadata
      await supabase.auth.admin?.updateUserById?.(userId, {
        user_metadata: { role: 'banned' }
      });

      await loadUsers();
      setShowUserModal(false);
    } catch (error) {
      console.error('Erreur bannissement:', error);
    }
  };

  const handleUnbanUser = async (userId: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: 'member' })
        .eq('id', userId);

      if (error) throw error;

      await supabase.auth.admin?.updateUserById?.(userId, {
        user_metadata: { role: 'member' }
      });

      await loadUsers();
      setShowUserModal(false);
    } catch (error) {
      console.error('Erreur réactivation:', error);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getFilteredMessages = () => {
    let filtered = [...messages];

    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(m =>
        m.content?.toLowerCase().includes(q) ||
        m.user_name.toLowerCase().includes(q)
      );
    }

    if (filterType === 'pinned') {
      filtered = filtered.filter(m => m.is_pinned);
    }

    return filtered;
  };

  if (loading) {
    return (
      <div className="min-h-screen p-4 lg:p-8 bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#d4af37] animate-spin mx-auto mb-4" />
          <p className="text-[#9b9b9d]">Chargement de la modération...</p>
        </div>
      </div>
    );
  }

  const filteredMessages = getFilteredMessages();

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
              <MessageCircle className="w-8 h-8 text-[#0a0a0f]" />
            </div>
            <div>
              <h1 className="text-4xl font-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
                <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
                  Modération du Chat
                </span>
              </h1>
              <p className="text-[#9b9b9d] text-lg">
                Gérez et modérez les conversations du groupe
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="bg-[#131318] border border-[#d4af37]/20 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <MessageCircle className="w-5 h-5 text-[#d4af37]" />
                <span className="text-2xl font-bold text-[#d4af37]">{stats.totalMessages}</span>
              </div>
              <p className="text-sm text-[#9b9b9d]">Messages totaux</p>
            </div>

            <div className="bg-[#131318] border border-[#d4af37]/20 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <Users className="w-5 h-5 text-[#d4af37]" />
                <span className="text-2xl font-bold text-[#d4af37]">{stats.totalUsers}</span>
              </div>
              <p className="text-sm text-[#9b9b9d]">Utilisateurs actifs</p>
            </div>

            <div className="bg-[#131318] border border-[#d4af37]/20 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <Pin className="w-5 h-5 text-[#d4af37]" />
                <span className="text-2xl font-bold text-[#d4af37]">{stats.pinnedMessages}</span>
              </div>
              <p className="text-sm text-[#9b9b9d]">Messages épinglés</p>
            </div>

            <div className="bg-[#131318] border border-[#d4af37]/20 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <Flag className="w-5 h-5 text-[#d4af37]" />
                <span className="text-2xl font-bold text-[#d4af37]">{stats.reportedMessages}</span>
              </div>
              <p className="text-sm text-[#9b9b9d]">Signalements</p>
            </div>
          </div>
        </motion.div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9b9b9d]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un message ou un utilisateur..."
              className="w-full pl-11 pr-4 py-3 bg-[#131318] border border-[#d4af37]/20 rounded-lg focus:border-[#d4af37] focus:outline-none focus:ring-2 focus:ring-[#d4af37]/20 transition-all text-[#e8e6e3]"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilterType('all')}
              className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${filterType === 'all'
                  ? 'bg-[#d4af37] text-[#0a0a0f]'
                  : 'bg-[#131318] text-[#9b9b9d] border border-[#d4af37]/20 hover:border-[#d4af37]/50'
                }`}
            >
              <Filter className="w-4 h-4" />
              Tous
            </button>
            <button
              onClick={() => setFilterType('pinned')}
              className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${filterType === 'pinned'
                  ? 'bg-[#d4af37] text-[#0a0a0f]'
                  : 'bg-[#131318] text-[#9b9b9d] border border-[#d4af37]/20 hover:border-[#d4af37]/50'
                }`}
            >
              <Pin className="w-4 h-4" />
              Épinglés
            </button>
          </div>
        </div>

        {/* Messages List */}
        <div className="space-y-4">
          {filteredMessages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#131318] border border-[#d4af37]/20 rounded-xl p-5 hover:border-[#d4af37]/50 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  {/* User info */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center text-[#0a0a0f] font-bold text-xs">
                      {message.user_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#e8e6e3]">{message.user_name}</span>
                        {message.is_pinned && (
                          <span className="flex items-center gap-1 px-2 py-0.5 bg-[#d4af37]/20 text-[#d4af37] rounded-full text-xs">
                            <Pin className="w-3 h-3" />
                            Épinglé
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#9b9b9d]">
                        <Calendar className="w-3 h-3" />
                        {formatDate(message.created_at)}
                        {message.sortie_id && (
                          <>
                            <span>•</span>
                            <span>Message lié à un événement</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Message content */}
                  {message.content && (
                    <p className="text-[#e8e6e3] mb-3">{message.content}</p>
                  )}
                  {message.image_url && (
                    <img
                      src={message.image_url}
                      alt="Message attachment"
                      className="max-w-sm rounded-lg mb-3"
                    />
                  )}

                  {/* Reactions */}
                  {message.reactions && message.reactions.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(
                        message.reactions.reduce((acc, r) => {
                          acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                          return acc;
                        }, {} as Record<string, number>)
                      ).map(([emoji, count]) => (
                        <div
                          key={emoji}
                          className="px-2 py-1 bg-[#1a1a20] rounded-full text-xs flex items-center gap-1"
                        >
                          <span>{emoji}</span>
                          <span className="text-[#9b9b9d]">{count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => handlePinMessage(message.id, !message.is_pinned)}
                    disabled={actionLoading === message.id}
                    className="p-2 text-[#9b9b9d] hover:text-[#d4af37] hover:bg-[#1a1a20] rounded-lg transition-colors"
                    title={message.is_pinned ? "Détacher" : "Épingler"}
                  >
                    {message.is_pinned ? (
                      <PinOff className="w-4 h-4" />
                    ) : (
                      <Pin className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setSelectedMessage(message);
                      setShowMessageModal(true);
                    }}
                    className="p-2 text-[#9b9b9d] hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                    title="Supprimer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      const user = users.find(u => u.id === message.user_id);
                      if (user) {
                        setSelectedUser(user);
                        setShowUserModal(true);
                      }
                    }}
                    className="p-2 text-[#9b9b9d] hover:text-orange-400 hover:bg-orange-400/10 rounded-lg transition-colors"
                    title="Voir l'utilisateur"
                  >
                    <UserX className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}

          {filteredMessages.length === 0 && (
            <div className="text-center py-16">
              <MessageCircle className="w-16 h-16 text-[#d4af37]/30 mx-auto mb-4" />
              <p className="text-[#9b9b9d] text-lg">Aucun message trouvé</p>
              {search && (
                <p className="text-[#6b6b6d]">Essayez une autre recherche</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Message Delete Modal */}
      <AnimatePresence>
        {showMessageModal && selectedMessage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowMessageModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#131318] border border-red-500/30 rounded-2xl p-8 max-w-lg w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-400" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-[#e8e6e3]" style={{ fontFamily: 'Playfair Display, serif' }}>
                    Supprimer le message
                  </h3>
                  <p className="text-[#9b9b9d]">Cette action est irréversible</p>
                </div>
              </div>

              <div className="bg-[#1a1a20] rounded-xl p-4 mb-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-6 h-6 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center text-[#0a0a0f] font-bold text-xs">
                    {selectedMessage.user_name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-[#e8e6e3]">{selectedMessage.user_name}</span>
                </div>
                <p className="text-[#e8e6e3]">{selectedMessage.content || 'Message avec image'}</p>
                {selectedMessage.image_url && (
                  <img src={selectedMessage.image_url} alt="" className="mt-3 rounded-lg max-h-48" />
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowMessageModal(false)}
                  className="flex-1 py-3 bg-[#1a1a20] text-[#9b9b9d] rounded-lg hover:bg-[#1f1f28] transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={() => handleDeleteMessage(selectedMessage.id)}
                  disabled={actionLoading === selectedMessage.id}
                  className="flex-1 py-3 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/30 transition-colors font-semibold disabled:opacity-50"
                >
                  {actionLoading === selectedMessage.id ? (
                    <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                  ) : (
                    'Supprimer'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* User Modal */}
      <AnimatePresence>
        {showUserModal && selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowUserModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#131318] border border-[#d4af37]/20 rounded-2xl p-8 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center mb-6">
                <div className="w-20 h-20 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center text-[#0a0a0f] font-bold text-2xl mx-auto mb-4">
                  {selectedUser.name.charAt(0).toUpperCase()}
                </div>
                <h3 className="text-2xl font-bold text-[#e8e6e3]" style={{ fontFamily: 'Playfair Display, serif' }}>
                  {selectedUser.name}
                </h3>
                <p className="text-[#9b9b9d]">{selectedUser.email}</p>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between py-2 border-b border-[#d4af37]/10">
                  <span className="text-[#9b9b9d]">Rôle</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${selectedUser.role === 'admin' || selectedUser.role === 'founder'
                      ? 'bg-[#d4af37]/20 text-[#d4af37]'
                      : selectedUser.role === 'banned'
                        ? 'bg-red-500/20 text-red-400'
                        : 'bg-[#1a1a20] text-[#9b9b9d]'
                    }`}>
                    {selectedUser.role === 'admin' ? 'Admin' :
                      selectedUser.role === 'founder' ? 'Fondateur' :
                        selectedUser.role === 'banned' ? 'Banni' : 'Membre'}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#d4af37]/10">
                  <span className="text-[#9b9b9d]">Inscrit le</span>
                  <span className="text-[#e8e6e3]">
                    {new Date(selectedUser.join_date).toLocaleDateString('fr-FR')}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#9b9b9d]">Messages</span>
                  <span className="text-[#e8e6e3] font-bold">
                    {messages.filter(m => m.user_id === selectedUser.id).length}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowUserModal(false)}
                  className="flex-1 py-3 bg-[#1a1a20] text-[#9b9b9d] rounded-lg hover:bg-[#1f1f28] transition-colors"
                >
                  Fermer
                </button>
                {selectedUser.role === 'banned' ? (
                  <button
                    onClick={() => handleUnbanUser(selectedUser.id)}
                    className="flex-1 py-3 bg-green-500/20 text-green-400 border border-green-500/30 rounded-lg hover:bg-green-500/30 transition-colors font-semibold"
                  >
                    <CheckCircle className="w-4 h-4 inline mr-2" />
                    Réactiver
                  </button>
                ) : selectedUser.role !== 'admin' && selectedUser.role !== 'founder' ? (
                  <button
                    onClick={() => handleBanUser(selectedUser.id)}
                    className="flex-1 py-3 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/30 transition-colors font-semibold"
                  >
                    <Ban className="w-4 h-4 inline mr-2" />
                    Bannir
                  </button>
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}