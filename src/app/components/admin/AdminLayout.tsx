import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import { Crown, BarChart3, Users, Calendar, MessageCircle, LogOut, Menu, X, Shield, ImageIcon } from 'lucide-react';
import { getCurrentUser, signOut } from '../../lib/auth';
import { GoldParticles } from '../GoldParticles';
import { motion, AnimatePresence } from 'motion/react';

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const currentUser = await getCurrentUser();
      if (!currentUser || currentUser.role !== 'admin') {
        navigate('/app');
      } else {
        setUser(currentUser);
      }
    } catch (error) {
      navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <GoldParticles />
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#d4af37] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#9b9b9d]">Chargement...</p>
        </div>
      </div>
    );
  }

  const navItems = [
    { path: '/admin', label: 'Dashboard', icon: BarChart3, exact: true },
    { path: '/admin/membres', label: 'Membres', icon: Users },
    { path: '/admin/evenements', label: 'Événements', icon: Calendar },
    { path: '/admin/galerie', label: 'Galerie', icon: ImageIcon }, 
    { path: '/admin/chat', label: 'Modération', icon: MessageCircle },
  ];

  const isActive = (path: string, exact = false) => {
    if (exact) return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-[#e8e6e3]">
      <GoldParticles />

      {/* Sidebar - Desktop */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:w-72 lg:flex lg:flex-col bg-[#131318] border-r border-[#d4af37]/20 z-40">
        <div className="flex items-center justify-center h-20 border-b border-[#d4af37]/20 px-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center">
              <Shield className="w-6 h-6 text-[#0a0a0f]" />
            </div>
            <div>
              <h1 className="font-bold text-lg" style={{ fontFamily: 'Playfair Display, serif' }}>
                <span className="bg-gradient-to-r from-[#f4e5c3] to-[#d4af37] bg-clip-text text-transparent">
                  Admin Panel
                </span>
              </h1>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all group ${
                isActive(item.path, item.exact)
                  ? 'bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f]'
                  : 'text-[#9b9b9d] hover:bg-[#1a1a20] hover:text-[#d4af37]'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}

          <Link
            to="/app"
            className="flex items-center space-x-3 px-4 py-3 rounded-lg text-[#9b9b9d] hover:bg-[#1a1a20] hover:text-[#d4af37] transition-all mt-4 border-t border-[#d4af37]/20 pt-4"
          >
            <Crown className="w-5 h-5" />
            <span className="font-medium">Espace membre</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-[#d4af37]/20">
          <div className="flex items-center space-x-3 px-4 py-3 bg-[#1a1a20] rounded-lg mb-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center text-[#0a0a0f] font-bold">
              {user?.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[#e8e6e3] truncate">{user?.name}</p>
              <p className="text-xs text-[#d4af37] truncate">Administrateur</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-[#9b9b9d] hover:text-[#d4af37] hover:bg-[#1a1a20] rounded-lg transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-[#131318] border-b border-[#d4af37]/20 z-50 flex items-center justify-between px-4">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center">
            <Shield className="w-5 h-5 text-[#0a0a0f]" />
          </div>
          <span className="font-bold text-sm" style={{ fontFamily: 'Playfair Display, serif' }}>
            <span className="bg-gradient-to-r from-[#f4e5c3] to-[#d4af37] bg-clip-text text-transparent">
              Admin
            </span>
          </span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="text-[#d4af37]"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'tween' }}
            className="lg:hidden fixed inset-0 bg-[#131318] z-40 pt-16"
          >
            <div className="flex flex-col h-full">
              <nav className="flex-1 px-4 py-6 space-y-2">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                      isActive(item.path, item.exact)
                        ? 'bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f]'
                        : 'text-[#9b9b9d] hover:bg-[#1a1a20] hover:text-[#d4af37]'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                ))}
              </nav>
              <div className="p-4 border-t border-[#d4af37]/20">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-[#9b9b9d] hover:text-[#d4af37] hover:bg-[#1a1a20] rounded-lg transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Déconnexion</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="lg:ml-72 pt-16 lg:pt-0 min-h-screen relative">
        <Outlet />
      </main>
    </div>
  );
}
