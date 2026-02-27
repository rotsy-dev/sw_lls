import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router';
import { MessageCircle, Search, UserPlus, Loader2 } from 'lucide-react';
import { supabase, getCurrentUser } from '../lib/auth';

interface Conversation {
    id: string;
    user1_id: string;
    user2_id: string;
    last_message: string | null;
    last_message_at: string;
    user1: {
        id: string;
        name: string;
        avatar_url: string | null;
    };
    user2: {
        id: string;
        name: string;
        avatar_url: string | null;
    };
    unread_count?: number;
}

export function ConversationsList() {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [user, setUser] = useState<any>(null);
    const [showNewChat, setShowNewChat] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        init();
    }, []);

    const init = async () => {
        const currentUser = await getCurrentUser();
        setUser(currentUser);

        if (currentUser) {
            await loadConversations();
            await loadUsers();
            subscribeToConversations();
        }
    };

    const loadConversations = async () => {
        try {
            const { data, error } = await supabase
                .from('private_conversations')
                .select(`
          *,
          user1:user1_id(id, name, avatar_url),
          user2:user2_id(id, name, avatar_url)
        `)
                .or(`user1_id.eq.${user?.id},user2_id.eq.${user?.id}`)
                .order('last_message_at', { ascending: false });

            if (error) throw error;

            // Compter les messages non lus
            const conversationsWithUnread = await Promise.all(
                (data || []).map(async (conv) => {
                    const { count } = await supabase
                        .from('private_messages')
                        .select('*', { count: 'exact', head: true })
                        .eq('conversation_id', conv.id)
                        .neq('user_id', user?.id)
                        .is('read_at', null);

                    return { ...conv, unread_count: count || 0 };
                })
            );

            setConversations(conversationsWithUnread);
        } catch (error) {
            console.error('Erreur chargement conversations:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadUsers = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, name, avatar_url, role')
                .neq('id', user?.id)
                .order('name');

            if (error) throw error;
            setUsers(data || []);
        } catch (error) {
            console.error('Erreur chargement utilisateurs:', error);
        }
    };

    const subscribeToConversations = () => {
        const subscription = supabase
            .channel('conversations')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'private_messages'
                },
                () => {
                    loadConversations();
                }
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    };

    const startNewConversation = async (otherUserId: string) => {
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
        }
    };

    const getOtherUser = (conv: Conversation) => {
        return conv.user1_id === user?.id ? conv.user2 : conv.user1;
    };

    const filteredUsers = users.filter(u =>
        u.name.toLowerCase().includes(search.toLowerCase())
    );

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 text-[#d4af37] animate-spin" />
            </div>
        );
    }

    return (
        <div className="bg-[#131318] border border-[#d4af37]/20 rounded-2xl overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-[#d4af37]/20">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-[#e8e6e3]" style={{ fontFamily: 'Playfair Display, serif' }}>
                        Messages privés
                    </h3>
                    <button
                        onClick={() => setShowNewChat(!showNewChat)}
                        className="p-2 text-[#9b9b9d] hover:text-[#d4af37] hover:bg-[#1a1a20] rounded-lg transition-colors"
                    >
                        <UserPlus className="w-5 h-5" />
                    </button>
                </div>

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9b9b9d]" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Rechercher..."
                        className="w-full pl-9 pr-4 py-2 bg-[#1a1a20] border border-[#d4af37]/20 rounded-lg focus:border-[#d4af37] focus:outline-none focus:ring-2 focus:ring-[#d4af37]/20 transition-all text-sm text-[#e8e6e3]"
                    />
                </div>
            </div>

            {/* New Chat Users List */}
            <AnimatePresence>
                {showNewChat && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-b border-[#d4af37]/20 overflow-hidden"
                    >
                        <div className="p-4 max-h-64 overflow-y-auto">
                            {filteredUsers.length === 0 ? (
                                <p className="text-center text-[#9b9b9d] py-4">Aucun utilisateur trouvé</p>
                            ) : (
                                filteredUsers.map((u) => (
                                    <button
                                        key={u.id}
                                        onClick={() => startNewConversation(u.id)}
                                        className="w-full flex items-center gap-3 p-2 hover:bg-[#1a1a20] rounded-lg transition-colors"
                                    >
                                        <div className="w-8 h-8 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center text-[#0a0a0f] font-bold text-xs">
                                            {u.name.charAt(0).toUpperCase()}
                                        </div>
                                        <span className="text-sm text-[#e8e6e3]">{u.name}</span>
                                    </button>
                                ))
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Conversations List */}
            <div className="divide-y divide-[#d4af37]/10">
                {conversations.length === 0 ? (
                    <div className="p-8 text-center">
                        <MessageCircle className="w-8 h-8 text-[#d4af37]/30 mx-auto mb-2" />
                        <p className="text-[#9b9b9d] text-sm">Aucune conversation</p>
                        <button
                            onClick={() => setShowNewChat(true)}
                            className="mt-2 text-xs text-[#d4af37] hover:underline"
                        >
                            Démarrer une discussion
                        </button>
                    </div>
                ) : (
                    conversations.map((conv) => {
                        const other = getOtherUser(conv);
                        return (
                            <motion.button
                                key={conv.id}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                onClick={() => navigate(`/app/chat/private/${conv.id}`)}
                                className="w-full p-4 flex items-center gap-3 hover:bg-[#1a1a20] transition-colors text-left"
                            >
                                <div className="relative">
                                    <div className="w-10 h-10 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center text-[#0a0a0f] font-bold">
                                        {other.name.charAt(0).toUpperCase()}
                                    </div>
                                    {conv.unread_count ? (
                                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                                            {conv.unread_count}
                                        </span>
                                    ) : null}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <span className="font-medium text-[#e8e6e3]">{other.name}</span>
                                        {conv.last_message_at && (
                                            <span className="text-xs text-[#9b9b9d]">
                                                {new Date(conv.last_message_at).toLocaleDateString()}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-sm text-[#9b9b9d] truncate mt-1">
                                        {conv.last_message || 'Nouvelle conversation'}
                                    </p>
                                </div>
                            </motion.button>
                        );
                    })
                )}
            </div>
        </div>
    );
}