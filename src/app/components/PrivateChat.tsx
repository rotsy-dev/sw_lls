import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useParams, useNavigate } from 'react-router';
import { Send, Image, Smile, ArrowLeft, Loader2, MoreVertical } from 'lucide-react';
import { supabase, getCurrentUser } from '../lib/auth';

interface PrivateMessage {
    id: string;
    conversation_id: string;
    user_id: string;
    content: string | null;
    image_url: string | null;
    read_at: string | null;
    created_at: string;
    user?: {
        name: string;
        avatar_url: string | null;
    };
}

interface Conversation {
    id: string;
    user1_id: string;
    user2_id: string;
    user1?: {
        id: string;
        name: string;
        avatar_url: string | null;
    };
    user2?: {
        id: string;
        name: string;
        avatar_url: string | null;
    };
}

const EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '🙏', '🎉', '🔥'];

export function PrivateChat() {
    const { conversationId } = useParams();
    const [messages, setMessages] = useState<PrivateMessage[]>([]);
    const [conversation, setConversation] = useState<Conversation | null>(null);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [user, setUser] = useState<any>(null);
    const [otherUser, setOtherUser] = useState<any>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    useEffect(() => {
        init();
    }, [conversationId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const init = async () => {
        const currentUser = await getCurrentUser();
        setUser(currentUser);

        if (currentUser && conversationId) {
            await loadConversation();
            await loadMessages();
            subscribeToMessages();
            markMessagesAsRead();
        }
    };

    const loadConversation = async () => {
        try {
            const { data, error } = await supabase
                .from('private_conversations')
                .select(`
          *,
          user1:user1_id(id, name, avatar_url),
          user2:user2_id(id, name, avatar_url)
        `)
                .eq('id', conversationId)
                .single();

            if (error) throw error;

            setConversation(data);

            // Déterminer l'autre utilisateur
            const other = data.user1_id === user?.id ? data.user2 : data.user1;
            setOtherUser(other);
        } catch (error) {
            console.error('Erreur chargement conversation:', error);
            navigate('/app/chat/private');
        }
    };

    const loadMessages = async () => {
        try {
            const { data, error } = await supabase
                .from('private_messages')
                .select(`
          *,
          user:user_id(name, avatar_url)
        `)
                .eq('conversation_id', conversationId)
                .order('created_at', { ascending: true });

            if (error) throw error;
            setMessages(data || []);
        } catch (error) {
            console.error('Erreur chargement messages:', error);
        } finally {
            setLoading(false);
        }
    };

    const subscribeToMessages = () => {
        const subscription = supabase
            .channel(`private:${conversationId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'private_messages',
                    filter: `conversation_id=eq.${conversationId}`
                },
                async (payload:any) => {
                    // Charger le message avec les infos utilisateur
                    const { data } = await supabase
                        .from('private_messages')
                        .select('*, user:user_id(name, avatar_url)')
                        .eq('id', payload.new.id)
                        .single();

                    if (data) {
                        setMessages(prev => [...prev, data]);

                        // Marquer comme lu si c'est de l'autre utilisateur
                        if (data.user_id !== user?.id) {
                            markMessagesAsRead();
                        }
                    }
                }
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    };

    const markMessagesAsRead = async () => {
        try {
            await supabase
                .from('private_messages')
                .update({ read_at: new Date().toISOString() })
                .eq('conversation_id', conversationId)
                .neq('user_id', user?.id)
                .is('read_at', null);
        } catch (error) {
            console.error('Erreur marquage lu:', error);
        }
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || sending || !user || !conversationId) return;

        setSending(true);
        try {
            const { error } = await supabase
                .from('private_messages')
                .insert([{
                    conversation_id: conversationId,
                    user_id: user.id,
                    content: newMessage.trim()
                }]);

            if (error) throw error;

            // Mettre à jour last_message de la conversation
            await supabase
                .from('private_conversations')
                .update({
                    last_message: newMessage.trim(),
                    last_message_at: new Date().toISOString()
                })
                .eq('id', conversationId);

            setNewMessage('');
        } catch (error) {
            console.error('Erreur envoi message:', error);
        } finally {
            setSending(false);
        }
    };

    const formatTime = (timestamp: string) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now.getTime() - date.getTime();

        if (diff < 60000) return 'À l\'instant';
        if (diff < 3600000) return `Il y a ${Math.floor(diff / 60000)} min`;
        return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-[#0a0a0f]">
                <Loader2 className="w-12 h-12 text-[#d4af37] animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex flex-col h-screen bg-[#0a0a0f]">
            {/* Header */}
            <div className="flex-shrink-0 bg-[#131318] border-b border-[#d4af37]/20 p-4">
                <div className="max-w-4xl mx-auto flex items-center gap-4">
                    <button
                        onClick={() => navigate('/app/chat/private')}
                        className="p-2 text-[#9b9b9d] hover:text-[#d4af37] hover:bg-[#1a1a20] rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>

                    <div className="flex items-center gap-3 flex-1">
                        <div className="w-10 h-10 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center text-[#0a0a0f] font-bold">
                            {otherUser?.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-[#e8e6e3]" style={{ fontFamily: 'Playfair Display, serif' }}>
                                {otherUser?.name}
                            </h2>
                            <p className="text-xs text-[#9b9b9d]">
                                {messages.filter(m => m.user_id !== user?.id && !m.read_at).length > 0
                                    ? 'En ligne'
                                    : 'Hors ligne'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4">
                <div className="max-w-4xl mx-auto space-y-4">
                    {messages.map((message) => {
                        const isOwnMessage = message.user_id === user?.id;

                        return (
                            <motion.div
                                key={message.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                            >
                                <div className={`max-w-md ${isOwnMessage ? 'items-end' : 'items-start'} flex flex-col`}>
                                    <div
                                        className={`px-4 py-3 rounded-2xl ${isOwnMessage
                                                ? 'bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f]'
                                                : 'bg-[#131318] text-[#e8e6e3] border border-[#d4af37]/20'
                                            }`}
                                    >
                                        <p className="break-words">{message.content}</p>
                                    </div>

                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-xs text-[#9b9b9d]">
                                            {formatTime(message.created_at)}
                                        </span>
                                        {isOwnMessage && message.read_at && (
                                            <span className="text-xs text-[#d4af37]">Vu</span>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                    <div ref={messagesEndRef} />
                </div>
            </div>

            {/* Input */}
            <div className="flex-shrink-0 bg-[#131318] border-t border-[#d4af37]/20 p-4">
                <form onSubmit={sendMessage} className="max-w-4xl mx-auto">
                    <div className="flex items-center space-x-2">
                        <div className="flex-1 relative">
                            <input
                                type="text"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                placeholder="Écrivez un message..."
                                className="w-full px-4 py-3 bg-[#1a1a20] border border-[#d4af37]/20 rounded-full focus:border-[#d4af37] focus:outline-none focus:ring-2 focus:ring-[#d4af37]/20 transition-all text-[#e8e6e3] pr-12"
                            />
                            <button
                                type="button"
                                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9b9b9d] hover:text-[#d4af37] transition-colors"
                            >
                                <Smile className="w-5 h-5" />
                            </button>

                            {/* Emoji Picker */}
                            <AnimatePresence>
                                {showEmojiPicker && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                        className="absolute bottom-full right-0 mb-2 bg-[#131318] border border-[#d4af37]/30 rounded-lg p-2 shadow-xl"
                                    >
                                        <div className="flex gap-1">
                                            {EMOJIS.map((emoji) => (
                                                <button
                                                    key={emoji}
                                                    type="button"
                                                    onClick={() => {
                                                        setNewMessage(prev => prev + emoji);
                                                        setShowEmojiPicker(false);
                                                    }}
                                                    className="w-8 h-8 hover:bg-[#1a1a20] rounded transition-colors"
                                                >
                                                    {emoji}
                                                </button>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                        <button
                            type="submit"
                            disabled={!newMessage.trim() || sending}
                            className="w-12 h-12 bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f] rounded-full flex items-center justify-center hover:shadow-[0_0_20px_rgba(212,175,55,0.5)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {sending ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <Send className="w-5 h-5" />
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}