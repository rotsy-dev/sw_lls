import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Users, UserPlus, UserX, Edit3, Search, Save, X, Shield, Crown, Upload, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/auth';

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

const ROLES = ['member', 'admin', 'founder'];
const AVATAR_COLORS = ['#d4af37', '#b8975a', '#8b7355', '#6b5435', '#4a3a25'];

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

export function AdminMembers() {
  const [members, setMembers] = useState<Member[]>([]);
  const [filtered, setFiltered] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState('');
  const [editName, setEditName] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => { loadMembers(); }, []);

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

  const loadMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('joined_at', { ascending: true });

      if (error) throw error;
      setMembers(data || []);
      setFiltered(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (memberId: string, file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Veuillez sélectionner une image');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast('L\'image ne doit pas dépasser 2MB');
      return;
    }

    setUploadingAvatar(memberId);
    try {
      // Upload to Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `avatars/${memberId}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      // Update profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          avatar_url: publicUrl,
          avatar_initials: null,
          avatar_color: null
        })
        .eq('id', memberId);

      if (updateError) throw updateError;

      showToast('Avatar mis à jour ✓');
      await loadMembers();
    } catch (error) {
      console.error('Erreur upload avatar:', error);
      showToast('Erreur lors de l\'upload');
    } finally {
      setUploadingAvatar(null);
    }
  };

  const handleRemoveAvatar = async (memberId: string) => {
    if (!confirm('Supprimer l\'avatar ?')) return;

    try {
      const member = members.find(m => m.id === memberId);
      if (member?.avatar_url) {
        // Extract filename from URL
        const urlParts = member.avatar_url.split('/');
        const fileName = urlParts[urlParts.length - 1];

        // Delete from storage
        await supabase.storage
          .from('avatars')
          .remove([`avatars/${fileName}`]);
      }

      // Generate new initials avatar
      const randomColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
      const initials = getInitials(member?.name || '');

      const { error } = await supabase
        .from('profiles')
        .update({
          avatar_url: null,
          avatar_initials: initials,
          avatar_color: randomColor
        })
        .eq('id', memberId);

      if (error) throw error;

      showToast('Avatar supprimé');
      await loadMembers();
    } catch (error) {
      console.error('Erreur suppression avatar:', error);
      showToast('Erreur lors de la suppression');
    }
  };

  const startEdit = (member: Member) => {
    setEditingId(member.id);
    setEditRole(member.role);
    setEditName(member.name);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditRole('');
    setEditName('');
  };

  const saveEdit = async (id: string) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ name: editName, role: editRole })
        .eq('id', id);

      if (error) throw error;

      // Mettre à jour auth metadata si changement de rôle
      await supabase.auth.admin?.updateUserById?.(id, {
        user_metadata: { role: editRole, name: editName },
      });

      showToast('Membre mis à jour ✓');
      cancelEdit();
      await loadMembers();
    } catch (err) {
      console.error(err);
      showToast('Erreur lors de la mise à jour');
    } finally {
      setSaving(false);
    }
  };

  const deleteMember = async (id: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', id);

      if (error) throw error;
      showToast('Membre supprimé');
      setDeleteConfirm(null);
      await loadMembers();
    } catch (err) {
      console.error(err);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#d4af37] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">

        {/* Toast */}
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-6 right-6 z-50 bg-[#d4af37] text-[#0a0a0f] px-5 py-3 rounded-xl font-semibold shadow-lg"
          >
            {toast}
          </motion.div>
        )}

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
            <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
              Gestion des Membres
            </span>
          </h1>
          <p className="text-[#9b9b9d] text-lg">
            {members.length} membre{members.length > 1 ? 's' : ''} au total
          </p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Total membres', value: members.length, icon: Users },
            { label: 'Admins / Fondateurs', value: members.filter(m => m.role !== 'member').length, icon: Shield },
            { label: 'Membres simples', value: members.filter(m => m.role === 'member').length, icon: Crown },
          ].map((stat) => (
            <div key={stat.label} className="bg-[#131318] border border-[#d4af37]/20 rounded-xl p-5 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#d4af37]/15 rounded-full flex items-center justify-center">
                <stat.icon className="w-5 h-5 text-[#d4af37]" />
              </div>
              <div>
                <div className="text-2xl font-bold text-[#d4af37]">{stat.value}</div>
                <div className="text-xs text-[#9b9b9d]">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9b9b9d]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, email ou rôle..."
              className="w-full pl-11 pr-4 py-3 bg-[#131318] border border-[#d4af37]/20 rounded-lg focus:border-[#d4af37] focus:outline-none focus:ring-2 focus:ring-[#d4af37]/20 transition-all text-[#e8e6e3]"
            />
          </div>
          <button
            onClick={() => showToast('Inviter un membre — fonctionnalité bientôt disponible')}
            className="px-6 py-3 bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f] font-semibold rounded-lg hover:shadow-[0_0_30px_rgba(212,175,55,0.5)] transition-all flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <UserPlus className="w-5 h-5" />
            Inviter un membre
          </button>
        </div>

        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-[#131318] border border-[#d4af37]/20 rounded-2xl overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#1a1a20] border-b border-[#d4af37]/20">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-[#d4af37] uppercase tracking-wider">Membre</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-[#d4af37] uppercase tracking-wider">Rôle</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-[#d4af37] uppercase tracking-wider">Événements</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-[#d4af37] uppercase tracking-wider">Inscrit</th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-[#d4af37] uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d4af37]/10">
                {filtered.map((member) => (
                  <tr key={member.id} className="hover:bg-[#1a1a20] transition-colors">

                    {/* Membre */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative group">
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-[#0a0a0f] font-bold text-sm flex-shrink-0 overflow-hidden"
                            style={!member.avatar_url ? { background: member.avatar_color || '#d4af37' } : undefined}
                          >
                            {member.avatar_url ? (
                              <img src={member.avatar_url} alt={member.name} className="w-full h-full object-cover" />
                            ) : (
                              member.avatar_initials || getInitials(member.name)
                            )}
                          </div>

                          {/* Upload overlay */}
                          <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <label className="cursor-pointer">
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleAvatarUpload(member.id, file);
                                }}
                                disabled={uploadingAvatar === member.id}
                              />
                              {uploadingAvatar === member.id ? (
                                <Loader2 className="w-4 h-4 text-white animate-spin" />
                              ) : (
                                <Upload className="w-4 h-4 text-white" />
                              )}
                            </label>
                          </div>

                          {/* Remove button if has avatar */}
                          {member.avatar_url && (
                            <button
                              onClick={() => handleRemoveAvatar(member.id)}
                              className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                              title="Supprimer l'avatar"
                            >
                              <X className="w-3 h-3 text-white" />
                            </button>
                          )}
                        </div>

                        <div>
                          {editingId === member.id ? (
                            <input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="text-sm bg-[#0a0a0f] border border-[#d4af37]/40 rounded px-2 py-1 text-[#e8e6e3] w-40 focus:outline-none focus:border-[#d4af37]"
                            />
                          ) : (
                            <div className="text-sm font-medium text-[#e8e6e3]">{member.name}</div>
                          )}
                          <div className="text-xs text-[#9b9b9d]">{member.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* Rôle */}
                    <td className="px-6 py-4">
                      {editingId === member.id ? (
                        <select
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                          className="text-sm bg-[#0a0a0f] border border-[#d4af37]/40 rounded px-2 py-1 text-[#e8e6e3] focus:outline-none focus:border-[#d4af37]"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>{getRoleLabel(r)}</option>
                          ))}
                        </select>
                      ) : (
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${member.role === 'admin' || member.role === 'founder'
                          ? 'bg-[#d4af37]/20 text-[#d4af37] border border-[#d4af37]/30'
                          : 'bg-[#1a1a20] text-[#9b9b9d] border border-[#d4af37]/10'
                          }`}>
                          {getRoleLabel(member.role)}
                        </span>
                      )}
                    </td>

                    {/* Événements */}
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-[#d4af37]">
                        {member.events_attended || 0}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="px-6 py-4 text-sm text-[#9b9b9d]">
                      {new Date(member.joined_at).toLocaleDateString('fr-FR', {
                        month: 'long',
                        year: 'numeric',
                      })}
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {editingId === member.id ? (
                          <>
                            <button
                              onClick={() => saveEdit(member.id)}
                              disabled={saving}
                              className="p-2 text-green-400 hover:bg-green-400/10 rounded-lg transition-colors"
                              title="Sauvegarder"
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="p-2 text-[#9b9b9d] hover:bg-[#1a1a20] rounded-lg transition-colors"
                              title="Annuler"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => startEdit(member)}
                              className="p-2 text-[#9b9b9d] hover:text-[#d4af37] hover:bg-[#1a1a20] rounded-lg transition-colors"
                              title="Modifier"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(member.id)}
                              className="p-2 text-[#9b9b9d] hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                              title="Supprimer"
                            >
                              <UserX className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filtered.length === 0 && (
            <div className="text-center py-12 text-[#9b9b9d]">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>{search ? `Aucun résultat pour "${search}"` : 'Aucun membre'}</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#131318] border border-red-500/30 rounded-2xl p-8 max-w-sm w-full text-center"
          >
            <UserX className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-[#e8e6e3] mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
              Confirmer la suppression
            </h3>
            <p className="text-[#9b9b9d] mb-6 text-sm">
              Cette action supprimera le profil du membre. Elle est irréversible.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-3 bg-[#1a1a20] text-[#9b9b9d] rounded-lg hover:bg-[#1f1f28] transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => deleteMember(deleteConfirm)}
                className="flex-1 py-3 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/30 transition-colors font-semibold"
              >
                Supprimer
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}