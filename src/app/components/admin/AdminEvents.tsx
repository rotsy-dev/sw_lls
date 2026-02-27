import { motion } from 'motion/react';
import { Calendar, Plus, Edit2, Trash2, X, Loader2, Image as ImageIcon, Users, MapPin, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { supabase, getCurrentUser, User } from '../../lib/auth';
import { ImageWithFallback } from '../figma/ImageWithFallback';

interface Sortie {
  id: string;
  title: string;
  date: string;
  location: string | null;
  participants: number;
  description: string | null;
  image: string | null;
  status: 'upcoming' | 'past' | 'cancelled';
  quarter: string | null;
  created_by: string | null;
  created_at: string;
}

export function AdminEvents() {
  const [sorties, setSorties] = useState<Sortie[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingSortie, setEditingSortie] = useState<Sortie | null>(null);
  const [formData, setFormData] = useState<Partial<Sortie>>({
    title: '',
    date: '',
    location: '',
    description: '',
    image: '',
    status: 'upcoming',
    quarter: ''
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    checkUser();
    fetchSorties();
  }, []);

  const checkUser = async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);

    if (currentUser && currentUser.role !== 'admin') {
      navigate('/events');
    }
  };

  const fetchSorties = async () => {
    try {
      const { data, error } = await supabase
        .from('sorties')
        .select('*')
        .order('date', { ascending: false });

      if (error) throw error;
      setSorties(data || []);
    } catch (error) {
      console.error('Erreur fetchSorties:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner une image');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('L\'image ne doit pas dépasser 5MB');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!selectedFile || !user) return null;

    setUploading(true);
    try {
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `events/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('events')
        .upload(fileName, selectedFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('events')
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (error) {
      console.error('Erreur upload:', error);
      alert('Erreur lors de l\'upload de l\'image');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setFormData({
      title: '',
      date: '',
      location: '',
      description: '',
      image: '',
      status: 'upcoming',
      quarter: ''
    });
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setEditingSortie(null);
    setShowForm(false);
  };

  const handleEdit = (sortie: Sortie) => {
    setEditingSortie(sortie);
    setFormData({
      title: sortie.title,
      date: sortie.date,
      location: sortie.location,
      description: sortie.description,
      image: sortie.image,
      status: sortie.status,
      quarter: sortie.quarter
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    try {
      let imageUrl = formData.image;

      // Upload new image if selected
      if (selectedFile) {
        const uploadedUrl = await uploadImage();
        if (uploadedUrl) {
          imageUrl = uploadedUrl;
        }
      }

      if (editingSortie) {
        // Mise à jour
        const { error } = await supabase
          .from('sorties')
          .update({
            ...formData,
            image: imageUrl,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingSortie.id);

        if (error) throw error;
      } else {
        // Création
        const { error } = await supabase
          .from('sorties')
          .insert([{
            ...formData,
            image: imageUrl,
            created_by: user.id,
            participants: 0
          }]);

        if (error) throw error;
      }

      await fetchSorties();
      resetForm();
    } catch (error) {
      console.error('Erreur sauvegarde:', error);
      alert('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet événement ?')) return;

    try {
      const { error } = await supabase
        .from('sorties')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchSorties();
    } catch (error) {
      console.error('Erreur suppression:', error);
      alert('Erreur lors de la suppression');
    }
  };

  const handleDuplicate = async (sortie: Sortie) => {
    try {
      const { error } = await supabase
        .from('sorties')
        .insert([{
          title: `${sortie.title} (copie)`,
          date: sortie.date,
          location: sortie.location,
          description: sortie.description,
          image: sortie.image,
          status: 'upcoming',
          quarter: sortie.quarter,
          created_by: user?.id,
          participants: 0
        }]);

      if (error) throw error;
      await fetchSorties();
    } catch (error) {
      console.error('Erreur duplication:', error);
      alert('Erreur lors de la duplication');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-4 lg:p-8 bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#d4af37] animate-spin mx-auto mb-4" />
          <p className="text-[#9b9b9d]">Chargement...</p>
        </div>
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen p-4 lg:p-8 bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <X className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-[#e8e6e3] mb-2">Accès refusé</h2>
          <p className="text-[#9b9b9d]">Vous devez être administrateur pour accéder à cette page</p>
          <button
            onClick={() => navigate('/events')}
            className="mt-4 px-6 py-2 bg-[#d4af37] text-[#0a0a0f] rounded-lg hover:bg-[#b8975a] transition-colors"
          >
            Retour aux événements
          </button>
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
          className="text-center mb-12"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full mb-4">
            <Calendar className="w-8 h-8 text-[#0a0a0f]" />
          </div>
          <h1 className="text-4xl font-bold mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
            <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
              Gestion des Événements
            </span>
          </h1>
          <p className="text-[#9b9b9d] text-lg mb-8">
            Créez et gérez les événements du cercle
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="px-8 py-4 bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f] font-semibold rounded-lg hover:shadow-[0_0_30px_rgba(212,175,55,0.5)] transition-all inline-flex items-center"
          >
            <Plus className="w-5 h-5 mr-2" />
            Créer un événement
          </button>
        </motion.div>

        {/* Formulaire de création/édition */}
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12 bg-[#131318] rounded-2xl border border-[#d4af37]/20 p-6"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-[#e8e6e3]">
                {editingSortie ? 'Modifier' : 'Créer'} un événement
              </h2>
              <button
                onClick={resetForm}
                className="p-2 hover:bg-[#1a1a22] rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-[#9b9b9d]" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Upload d'image */}
              <div className="border-2 border-dashed border-[#d4af37]/30 rounded-lg p-6 text-center hover:border-[#d4af37] transition-colors">
                {previewUrl ? (
                  <div className="relative max-w-md mx-auto">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        if (previewUrl) URL.revokeObjectURL(previewUrl);
                        setPreviewUrl(null);
                      }}
                      className="absolute top-2 right-2 p-1 bg-red-500/80 rounded-full hover:bg-red-500 transition-colors"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>
                ) : formData.image && !selectedFile ? (
                  <div className="relative max-w-md mx-auto">
                    <img
                      src={formData.image}
                      alt={formData.title}
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, image: '' }))}
                      className="absolute top-2 right-2 p-1 bg-red-500/80 rounded-full hover:bg-red-500 transition-colors"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer block">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <Upload className="w-12 h-12 text-[#d4af37]/50 mx-auto mb-4" />
                    <p className="text-[#9b9b9d] mb-2">
                      Cliquez pour sélectionner une image
                    </p>
                    <p className="text-sm text-[#6b6b6d]">
                      PNG, JPG, WEBP (max. 5MB)
                    </p>
                  </label>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#9b9b9d] text-sm mb-2">Titre *</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#d4af37]/20 rounded-lg text-[#e8e6e3] focus:border-[#d4af37] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#9b9b9d] text-sm mb-2">Date *</label>
                  <input
                    type="text"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    placeholder="Mai 2026"
                    required
                    className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#d4af37]/20 rounded-lg text-[#e8e6e3] focus:border-[#d4af37] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#9b9b9d] text-sm mb-2">Lieu</label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location || ''}
                    onChange={handleInputChange}
                    placeholder="Chamonix, France"
                    className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#d4af37]/20 rounded-lg text-[#e8e6e3] focus:border-[#d4af37] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#9b9b9d] text-sm mb-2">Trimestre</label>
                  <input
                    type="text"
                    name="quarter"
                    value={formData.quarter || ''}
                    onChange={handleInputChange}
                    placeholder="T2 2026"
                    className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#d4af37]/20 rounded-lg text-[#e8e6e3] focus:border-[#d4af37] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#9b9b9d] text-sm mb-2">Statut</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#d4af37]/20 rounded-lg text-[#e8e6e3] focus:border-[#d4af37] outline-none"
                  >
                    <option value="upcoming">À venir</option>
                    <option value="past">Passé</option>
                    <option value="cancelled">Annulé</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[#9b9b9d] text-sm mb-2">Description</label>
                <textarea
                  name="description"
                  value={formData.description || ''}
                  onChange={handleInputChange}
                  rows={4}
                  className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#d4af37]/20 rounded-lg text-[#e8e6e3] focus:border-[#d4af37] outline-none"
                />
              </div>
              <div className="flex justify-end gap-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 border border-[#d4af37]/30 text-[#9b9b9d] rounded-lg hover:border-[#d4af37]/50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-6 py-2 bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f] font-semibold rounded-lg hover:shadow-[0_0_20px_rgba(212,175,55,0.3)] transition-all disabled:opacity-50 inline-flex items-center"
                >
                  {saving || uploading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      {uploading ? 'Upload...' : 'Sauvegarde...'}
                    </>
                  ) : editingSortie ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* Liste des événements */}
        <div className="space-y-6">
          {sorties.map((sortie) => (
            <motion.div
              key={sortie.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#131318] rounded-2xl border border-[#d4af37]/20 overflow-hidden hover:border-[#d4af37]/50 transition-all"
            >
              <div className="flex flex-col md:flex-row">
                {/* Image */}
                <div className="md:w-48 h-48 md:h-auto relative">
                  <ImageWithFallback
                    src={sortie.image || 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=1080'}
                    alt={sortie.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0f] via-transparent to-transparent opacity-50" />
                </div>

                {/* Contenu */}
                <div className="flex-1 p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-[#e8e6e3] mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
                        {sortie.title}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${sortie.status === 'upcoming'
                          ? 'bg-green-500/20 text-green-400'
                          : sortie.status === 'past'
                            ? 'bg-[#d4af37]/20 text-[#d4af37]'
                            : 'bg-red-500/20 text-red-400'
                          }`}>
                          {sortie.status === 'upcoming' ? 'À venir' : sortie.status === 'past' ? 'Passé' : 'Annulé'}
                        </span>
                        <span className="px-2 py-1 bg-[#0a0a0f] rounded-full text-xs text-[#9b9b9d]">
                          {sortie.quarter || sortie.date}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(sortie)}
                        className="p-2 hover:bg-[#1a1a22] rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit2 className="w-4 h-4 text-[#d4af37]" />
                      </button>
                      {/* <button
                        onClick={() => handleDuplicate(sortie)}
                        className="p-2 hover:bg-[#1a1a22] rounded-lg transition-colors"
                        title="Dupliquer"
                      >
                        <ImageIcon className="w-4 h-4 text-[#9b9b9d]" />
                      </button> */}
                      <button
                        onClick={() => handleDelete(sortie.id)}
                        className="p-2 hover:bg-[#1a1a22] rounded-lg transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>

                  <p className="text-[#9b9b9d] mb-4 line-clamp-2">{sortie.description}</p>

                  <div className="flex flex-wrap gap-4 text-sm text-[#9b9b9d]">
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1 text-[#d4af37]" />
                      <span>{sortie.date}</span>
                    </div>
                    {sortie.location && (
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-1 text-[#d4af37]" />
                        <span>{sortie.location}</span>
                      </div>
                    )}
                    <div className="flex items-center">
                      <Users className="w-4 h-4 mr-1 text-[#d4af37]" />
                      <span>{sortie.participants} participants</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}