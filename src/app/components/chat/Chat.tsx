import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Image, Smile, Loader2, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router';
import { supabase, getCurrentUser } from '../../lib/auth';

interface Message {
  id: string;
  user_id: string;
  user_name: string;
  content: string | null;
  image_url: string | null;
  created_at: string;
  reactions: Reaction[];
}

interface Reaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

const EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '🙏', '🎉', '🔥'];

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    init();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const init = async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);

    if (currentUser) {
      await loadMessages();
      subscribeToMessages();
    }
  };

  const loadMessages = async () => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          reactions (*)
        `)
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
    const messageSubscription = supabase
      .channel('public:messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        async (payload) => {
          const { data } = await supabase
            .from('messages')
            .select('*, reactions (*)')
            .eq('id', payload.new.id)
            .single();

          if (data) {
            setMessages(prev => [...prev, data]);
          }
        }
      )
      .subscribe();

    const reactionSubscription = supabase
      .channel('public:reactions')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reactions' },
        () => {
          loadMessages();
        }
      )
      .subscribe();

    return () => {
      messageSubscription.unsubscribe();
      reactionSubscription.unsubscribe();
    };
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newMessage.trim() && !uploadingImage) || sending || !user) return;

    setSending(true);
    try {
      const { error } = await supabase
        .from('messages')
        .insert([{
          user_id: user.id,
          user_name: user.name,
          content: newMessage.trim() || null,
          image_url: null,
          sortie_id: null
        }]);

      if (error) throw error;

      setNewMessage('');
    } catch (error) {
      console.error('Erreur envoi message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner une image');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('L\'image ne doit pas dépasser 5MB');
      return;
    }

    setUploadingImage(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `chat/${user.id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('chat')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('chat')
        .getPublicUrl(fileName);

      const { error } = await supabase
        .from('messages')
        .insert([{
          user_id: user.id,
          user_name: user.name,
          content: newMessage.trim() || null,
          image_url: publicUrl,
          sortie_id: null
        }]);

      if (error) throw error;

      setNewMessage('');
    } catch (error) {
      console.error('Erreur upload image:', error);
      alert('Erreur lors de l\'upload de l\'image');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const addReaction = async (messageId: string, emoji: string) => {
    if (!user) return;

    try {
      const { data: existing } = await supabase
        .from('reactions')
        .select('id')
        .eq('message_id', messageId)
        .eq('user_id', user.id)
        .eq('emoji', emoji)
        .single();

      if (existing) {
        await supabase
          .from('reactions')
          .delete()
          .eq('id', existing.id);
      } else {
        await supabase
          .from('reactions')
          .insert([{
            message_id: messageId,
            user_id: user.id,
            emoji
          }]);
      }

      setShowEmojiPicker(null);
    } catch (error) {
      console.error('Erreur réaction:', error);
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    if (diff < 60000) return 'À l\'instant';
    if (diff < 3600000) return `Il y a ${Math.floor(diff / 60000)} min`;
    if (diff < 86400000) return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0a0a0f]">
        <div className="text-center">
          <Loader2 className="w-16 h-16 text-[#d4af37] animate-spin mx-auto mb-4" />
          <p className="text-[#9b9b9d]">Chargement du chat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0f]">
      {/* Header */}
      <div className="flex-shrink-0 bg-[#131318] border-b border-[#d4af37]/20 p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold" style={{ fontFamily: 'Playfair Display, serif' }}>
              <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
                Chat du Cercle
              </span>
            </h2>
            <p className="text-sm text-[#9b9b9d]">
              {messages.length} message{messages.length > 1 ? 's' : ''}
            </p>
          </div>

          {/* Bouton Messages Privés */}
          <button
            onClick={() => navigate('/app/chat/private')}
            className="flex items-center gap-2 px-4 py-2 bg-[#1a1a20] text-[#d4af37] rounded-lg hover:bg-[#1f1f28] transition-colors border border-[#d4af37]/20"
          >
            <MessageSquare className="w-4 h-4" />
            <span className="text-sm hidden sm:inline">Messages privés</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-4xl mx-auto space-y-4">
          <AnimatePresence>
            {messages.map((message) => {
              const isOwnMessage = message.user_id === user?.id;

              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-md ${isOwnMessage ? 'items-end' : 'items-start'} flex flex-col`}>
                    {!isOwnMessage && (
                      <span className="text-xs text-[#d4af37] mb-1 px-3">{message.user_name}</span>
                    )}

                    <div className="group relative">
                      <div
                        className={`px-4 py-3 rounded-2xl ${isOwnMessage
                            ? 'bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f]'
                            : 'bg-[#131318] text-[#e8e6e3] border border-[#d4af37]/20'
                          }`}
                      >
                        {message.content && <p className="break-words">{message.content}</p>}
                        {message.image_url && (
                          <img
                            src={message.image_url}
                            alt="Shared"
                            className="mt-2 rounded-lg max-w-xs cursor-pointer hover:opacity-90 transition-opacity"
                            onClick={() => window.open(message.image_url!, '_blank')}
                          />
                        )}
                      </div>

                      {/* Reactions */}
                      {message.reactions && message.reactions.length > 0 && (
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {Object.entries(
                            message.reactions.reduce((acc, r) => {
                              acc[r.emoji] = acc[r.emoji] || [];
                              acc[r.emoji].push(r.user_id);
                              return acc;
                            }, {} as Record<string, string[]>)
                          ).map(([emoji, users]) => (
                            <button
                              key={emoji}
                              onClick={() => addReaction(message.id, emoji)}
                              className={`px-2 py-0.5 rounded-full text-xs flex items-center space-x-1 ${users.includes(user?.id)
                                  ? 'bg-[#d4af37]/20 border border-[#d4af37]'
                                  : 'bg-[#1a1a20] border border-[#d4af37]/20'
                                } hover:border-[#d4af37] transition-colors`}
                            >
                              <span>{emoji}</span>
                              <span className="text-[#9b9b9d]">{users.length}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Emoji button */}
                      <button
                        onClick={() => setShowEmojiPicker(showEmojiPicker === message.id ? null : message.id)}
                        className="absolute -right-2 top-0 opacity-0 group-hover:opacity-100 p-1 bg-[#1a1a20] border border-[#d4af37]/20 rounded-full hover:bg-[#1f1f28] transition-all"
                      >
                        <Smile className="w-4 h-4 text-[#d4af37]" />
                      </button>

                      {/* Emoji Picker */}
                      <AnimatePresence>
                        {showEmojiPicker === message.id && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: -10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className={`absolute ${isOwnMessage ? 'right-0' : 'left-0'} top-full mt-2 bg-[#131318] border border-[#d4af37]/30 rounded-lg p-2 shadow-xl z-10`}
                          >
                            <div className="flex gap-1">
                              {EMOJIS.map((emoji) => (
                                <button
                                  key={emoji}
                                  onClick={() => addReaction(message.id, emoji)}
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

                    <span className="text-xs text-[#9b9b9d] mt-1 px-3">
                      {formatTime(message.created_at)}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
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
                disabled={sending || uploadingImage}
                className="w-full px-4 py-3 bg-[#1a1a20] border border-[#d4af37]/20 rounded-full focus:border-[#d4af37] focus:outline-none focus:ring-2 focus:ring-[#d4af37]/20 transition-all text-[#e8e6e3] pr-12 disabled:opacity-50"
              />
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9b9b9d] hover:text-[#d4af37] transition-colors disabled:opacity-50"
              >
                {uploadingImage ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Image className="w-5 h-5" />
                )}
              </button>
            </div>
            <button
              type="submit"
              disabled={(!newMessage.trim() && !uploadingImage) || sending || uploadingImage}
              className="w-12 h-12 bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f] rounded-full flex items-center justify-center hover:shadow-[0_0_20px_rgba(212,175,55,0.5)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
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