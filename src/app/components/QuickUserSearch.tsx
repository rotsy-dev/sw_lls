import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { Search, MessageSquare } from 'lucide-react';
import { supabase } from '../lib/auth';
import { motion, AnimatePresence } from 'motion/react';

interface QuickUserSearchProps {
    currentUserId: string;
}

export function QuickUserSearch({ currentUserId }: QuickUserSearchProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const searchRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (search.length >= 2) {
            searchUsers();
        } else {
            setUsers([]);
        }
    }, [search]);

    const searchUsers = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, name, avatar_url, role')
                .neq('id', currentUserId)
                .ilike('name', `%${search}%`)
                .limit(5);

            if (error) throw error;
            setUsers(data || []);
        } catch (error) {
            console.error('Erreur recherche:', error);
        } finally {
            setLoading(false);
        }
    };

    const startConversation = async (otherUserId: string) => {
        try {
            // Vérifier si une conversation existe déjà
            const { data: existing } = await supabase
                .from('private_conversations')
                .select('id')
                .or(`and(user1_id.eq.${currentUserId},user2_id.eq.${otherUserId}),and(user1_id.eq.${otherUserId},user2_id.eq.${currentUserId})`)
                .maybeSingle();

            if (existing) {
                navigate(`/app/chat/private/${existing.id}`);
            } else {
                const { data, error } = await supabase
                    .from('private_conversations')
                    .insert([{
                        user1_id: currentUserId,
                        user2_id: otherUserId
                    }])
                    .select()
                    .single();

                if (error) throw error;
                navigate(`/app/chat/private/${data.id}`);
            }
            setIsOpen(false);
            setSearch('');
        } catch (error) {
            console.error('Erreur:', error);
        }
    };

    return (
        <div className="relative" ref={searchRef} style={{ zIndex: 9999 }}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 text-[#9b9b9d] hover:text-[#d4af37] hover:bg-[#1a1a20] rounded-lg transition-colors"
                title="Nouveau message"
            >
                <MessageSquare className="w-5 h-5" />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        className="absolute right-0 mt-2 w-80 bg-[#131318] border border-[#d4af37]/20 rounded-xl shadow-2xl overflow-hidden"
                        style={{ zIndex: 9999 }}
                    >
                        <div className="p-3 border-b border-[#d4af37]/20">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9b9b9d]" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Rechercher un membre..."
                                    className="w-full pl-9 pr-4 py-2 bg-[#1a1a20] border border-[#d4af37]/20 rounded-lg focus:border-[#d4af37] focus:outline-none text-sm text-[#e8e6e3]"
                                    autoFocus
                                />
                            </div>
                        </div>

                        <div className="max-h-60 overflow-y-auto">
                            {loading ? (
                                <div className="p-4 text-center text-[#9b9b9d]">Recherche...</div>
                            ) : users.length > 0 ? (
                                users.map((user) => (
                                    <button
                                        key={user.id}
                                        onClick={() => startConversation(user.id)}
                                        className="w-full flex items-center gap-3 p-3 hover:bg-[#1a1a20] transition-colors"
                                    >
                                        <div className="w-8 h-8 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center text-[#0a0a0f] font-bold text-xs">
                                            {user.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="flex-1 text-left">
                                            <p className="text-sm font-medium text-[#e8e6e3]">{user.name}</p>
                                            <p className="text-xs text-[#9b9b9d]">{user.role === 'admin' ? 'Admin' : 'Membre'}</p>
                                        </div>
                                    </button>
                                ))
                            ) : search.length >= 2 ? (
                                <div className="p-4 text-center text-[#9b9b9d]">Aucun résultat</div>
                            ) : (
                                <div className="p-4 text-center text-[#9b9b9d] text-sm">
                                    Tapez au moins 2 caractères
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}