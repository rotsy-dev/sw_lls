import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, BellRing, X, Check, MessageCircle, Heart, AtSign, Loader2 } from 'lucide-react';
import { useNotifications } from '../hooks/useNotifications';
import { useNavigate } from 'react-router';

interface NotificationBellProps {
    userId: string;
}

export function NotificationBell({ userId }: NotificationBellProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
    const { notifications, unreadCount, markAsRead, markAllAsRead, loading } = useNotifications(userId);
    const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
    const buttonRef = useRef<HTMLButtonElement>(null);
    const navigate = useNavigate();

    useEffect(() => {
        if ('Notification' in window) {
            setNotificationPermission(Notification.permission);
        }

        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            const dropdown = document.getElementById('notif-dropdown');
            if (
                dropdown && !dropdown.contains(target) &&
                buttonRef.current && !buttonRef.current.contains(target)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const openDropdown = () => {
        if (!buttonRef.current) return;

        const rect = buttonRef.current.getBoundingClientRect();
        const dropdownWidth = 340;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const GAP = 8;
        const dropdownHeight = 420;

        // Horizontal
        let left = rect.left;
        if (left + dropdownWidth > viewportWidth - GAP) {
            left = viewportWidth - dropdownWidth - GAP;
        }
        if (left < GAP) left = GAP;

        // Vertical — toujours ancré au bouton
        const spaceBelow = viewportHeight - rect.bottom - GAP;
        const openUpward = spaceBelow < 200; // pas assez de place en bas

        const top = openUpward ? undefined : rect.bottom + GAP;
        const bottom = openUpward ? viewportHeight - rect.top + GAP : undefined;
        const maxHeight = openUpward
            ? Math.min(dropdownHeight, rect.top - GAP)
            : Math.min(dropdownHeight, spaceBelow);

        setDropdownStyle({
            position: 'fixed',
            top,
            bottom,
            left,
            width: Math.min(dropdownWidth, viewportWidth - GAP * 2),
            maxHeight,
            zIndex: 99999,
        });

        setIsOpen((prev) => !prev);
    };

    const requestNotificationPermission = async () => {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            setNotificationPermission(permission);
        }
    };

    const handleNotificationClick = async (notification: any) => {
        await markAsRead(notification.id);
        setIsOpen(false);

        if (notification.type === 'private_message') {
            navigate(`/app/chat/private/${notification.data?.conversation_id}`);
        } else if (notification.type === 'group_message' || notification.type === 'reaction') {
            navigate('/app/chat');
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'private_message': return <MessageCircle className="w-4 h-4 text-[#d4af37]" />;
            case 'group_message': return <MessageCircle className="w-4 h-4 text-green-400" />;
            case 'reaction': return <Heart className="w-4 h-4 text-red-400" />;
            case 'mention': return <AtSign className="w-4 h-4 text-blue-400" />;
            default: return <Bell className="w-4 h-4 text-[#d4af37]" />;
        }
    };

    const formatTime = (date: string) => {
        const now = new Date();
        const notifDate = new Date(date);
        const diff = now.getTime() - notifDate.getTime();

        if (diff < 60000) return 'À l\'instant';
        if (diff < 3600000) return `Il y a ${Math.floor(diff / 60000)} min`;
        if (diff < 86400000) return notifDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        return notifDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    };

    const dropdown = (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    id="notif-dropdown"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                    style={dropdownStyle}
                    className="bg-[#131318] border border-[#d4af37]/20 rounded-xl shadow-2xl flex flex-col overflow-hidden"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b border-[#d4af37]/20 bg-[#1a1a20] flex-shrink-0">
                        <h3 className="font-bold text-[#e8e6e3]" style={{ fontFamily: 'Playfair Display, serif' }}>
                            Notifications
                        </h3>
                        <div className="flex items-center gap-2">
                            {notificationPermission !== 'granted' && (
                                <button onClick={requestNotificationPermission} className="text-xs text-[#d4af37] hover:underline">
                                    Activer
                                </button>
                            )}
                            {unreadCount > 0 && (
                                <button onClick={markAllAsRead} className="text-xs text-[#9b9b9d] hover:text-[#d4af37] flex items-center gap-1">
                                    <Check className="w-3 h-3" />
                                    Tout marquer lu
                                </button>
                            )}
                            <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-[#2a2a30] rounded-lg transition-colors">
                                <X className="w-4 h-4 text-[#9b9b9d]" />
                            </button>
                        </div>
                    </div>

                    {/* List */}
                    <div className="overflow-y-auto flex-1">
                        {loading ? (
                            <div className="p-8 text-center">
                                <Loader2 className="w-8 h-8 text-[#d4af37] animate-spin mx-auto" />
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="p-8 text-center">
                                <Bell className="w-8 h-8 text-[#d4af37]/30 mx-auto mb-2" />
                                <p className="text-[#9b9b9d] text-sm">Aucune notification</p>
                            </div>
                        ) : (
                            notifications.map((notif) => (
                                <motion.div
                                    key={notif.id}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className={`p-4 border-b border-[#d4af37]/10 hover:bg-[#1a1a20] cursor-pointer transition-colors ${!notif.read_at ? 'bg-[#d4af37]/5' : ''}`}
                                    onClick={() => handleNotificationClick(notif)}
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="flex-shrink-0 w-8 h-8 bg-[#1a1a20] rounded-full flex items-center justify-center">
                                            {getIcon(notif.type)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-[#e8e6e3]">{notif.title}</p>
                                            <p className="text-xs text-[#9b9b9d] mt-1 line-clamp-2">{notif.content}</p>
                                            <p className="text-xs text-[#6b6b6d] mt-1">{formatTime(notif.created_at)}</p>
                                        </div>
                                        {!notif.read_at && (
                                            <div className="w-2 h-2 bg-[#d4af37] rounded-full flex-shrink-0 mt-2" />
                                        )}
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    {notifications.length > 0 && (
                        <div className="p-3 border-t border-[#d4af37]/20 bg-[#1a1a20] text-center flex-shrink-0">
                            <button
                                onClick={() => { setIsOpen(false); navigate('/app/notifications'); }}
                                className="text-sm text-[#d4af37] hover:underline"
                            >
                                Voir toutes les notifications
                            </button>
                        </div>
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    );

    return (
        <div className="relative">
            <button
                ref={buttonRef}
                onClick={openDropdown}
                className="relative p-2 text-[#9b9b9d] hover:text-[#d4af37] hover:bg-[#1a1a20] rounded-lg transition-colors"
            >
                {unreadCount > 0 ? <BellRing className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
                {unreadCount > 0 && (
                    <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-xs rounded-full flex items-center justify-center px-1"
                    >
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </motion.span>
                )}
            </button>

            {createPortal(dropdown, document.body)}
        </div>
    );
}