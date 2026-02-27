import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
    Image as ImageIcon,
    Plus,
    Trash2,
    X,
    Loader2,
    Upload,
    Calendar,
    Tag,
    Link as LinkIcon
} from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { supabase, getCurrentUser, User } from '../../lib/auth';
import { useNavigate } from 'react-router';

interface Photo {
    id: string;
    url: string;
    title: string | null;
    event_name: string | null;
    date: string | null;
    sortie_id: string | null;
    uploaded_by: string | null;
    created_at: string;
}

interface Sortie {
    id: string;
    title: string;
    date: string;
}

export function AdminGallery() {
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [sorties, setSorties] = useState<Sortie[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<User | null>(null);
    const [showUploadForm, setShowUploadForm] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        event_name: '',
        date: '',
        sortie_id: ''
    });
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const navigate = useNavigate();

    useEffect(() => {
        checkUser();
        fetchPhotos();
        fetchSorties();
    }, []);

    const checkUser = async () => {
        const currentUser = await getCurrentUser();
        setUser(currentUser);

        if (currentUser && currentUser.role !== 'admin') {
            navigate('/gallery');
        }
    };

    const fetchPhotos = async () => {
        try {
            const { data, error } = await supabase
                .from('photos')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPhotos(data || []);
        } catch (error) {
            console.error('Erreur fetchPhotos:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchSorties = async () => {
        try {
            const { data, error } = await supabase
                .from('sorties')
                .select('id, title, date')
                .order('date', { ascending: false });

            if (error) throw error;
            setSorties(data || []);
        } catch (error) {
            console.error('Erreur fetchSorties:', error);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Vérifier le type de fichier
        if (!file.type.startsWith('image/')) {
            alert('Veuillez sélectionner une image');
            return;
        }

        // Vérifier la taille (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert('L\'image ne doit pas dépasser 5MB');
            return;
        }

        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const resetForm = () => {
        setFormData({
            title: '',
            event_name: '',
            date: '',
            sortie_id: ''
        });
        setSelectedFile(null);
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
        }
        setShowUploadForm(false);
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !selectedFile) return;

        setUploading(true);
        try {
            // 1. Upload image to Supabase Storage
            const fileExt = selectedFile.name.split('.').pop();
            const fileName = `${user.id}-${Date.now()}.${fileExt}`;
            const filePath = `gallery/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('photos')
                .upload(filePath, selectedFile);

            if (uploadError) throw uploadError;

            // 2. Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('photos')
                .getPublicUrl(filePath);

            // 3. Save photo record
            const { error: dbError } = await supabase
                .from('photos')
                .insert([{
                    url: publicUrl,
                    title: formData.title || null,
                    event_name: formData.event_name || null,
                    date: formData.date || null,
                    sortie_id: formData.sortie_id || null,
                    uploaded_by: user.id
                }]);

            if (dbError) throw dbError;

            await fetchPhotos();
            resetForm();
        } catch (error) {
            console.error('Erreur upload:', error);
            alert('Erreur lors de l\'upload de l\'image');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (photo: Photo) => {
        if (!confirm('Êtes-vous sûr de vouloir supprimer cette photo ?')) return;

        try {
            // Extraire le chemin du fichier de l'URL
            const urlParts = photo.url.split('/');
            const fileName = urlParts[urlParts.length - 1];
            const filePath = `gallery/${fileName}`;

            // Supprimer du storage
            await supabase.storage
                .from('photos')
                .remove([filePath]);

            // Supprimer de la base de données
            const { error } = await supabase
                .from('photos')
                .delete()
                .eq('id', photo.id);

            if (error) throw error;

            await fetchPhotos();
        } catch (error) {
            console.error('Erreur suppression:', error);
            alert('Erreur lors de la suppression');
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
                        onClick={() => navigate('/gallery')}
                        className="mt-4 px-6 py-2 bg-[#d4af37] text-[#0a0a0f] rounded-lg hover:bg-[#b8975a] transition-colors"
                    >
                        Retour à la galerie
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
                        <ImageIcon className="w-8 h-8 text-[#0a0a0f]" />
                    </div>
                    <h1 className="text-4xl font-bold mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
                        <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
                            Gestion de la Galerie
                        </span>
                    </h1>
                    <p className="text-[#9b9b9d] text-lg mb-8">
                        Ajoutez et gérez les photos du cercle
                    </p>
                    <button
                        onClick={() => setShowUploadForm(true)}
                        className="px-8 py-4 bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f] font-semibold rounded-lg hover:shadow-[0_0_30px_rgba(212,175,55,0.5)] transition-all inline-flex items-center"
                    >
                        <Plus className="w-5 h-5 mr-2" />
                        Ajouter des photos
                    </button>
                </motion.div>

                {/* Upload Form */}
                {showUploadForm && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-12 bg-[#131318] rounded-2xl border border-[#d4af37]/20 p-6"
                    >
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-[#e8e6e3]">
                                Ajouter une photo
                            </h2>
                            <button
                                onClick={resetForm}
                                className="p-2 hover:bg-[#1a1a22] rounded-lg transition-colors"
                            >
                                <X className="w-5 h-5 text-[#9b9b9d]" />
                            </button>
                        </div>

                        <form onSubmit={handleUpload} className="space-y-6">
                            {/* Zone d'upload */}
                            <div className="border-2 border-dashed border-[#d4af37]/30 rounded-lg p-8 text-center hover:border-[#d4af37] transition-colors">
                                {previewUrl ? (
                                    <div className="relative max-w-md mx-auto">
                                        <ImageWithFallback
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

                            {/* Formulaire */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[#9b9b9d] text-sm mb-2">
                                        <Tag className="w-4 h-4 inline mr-1" />
                                        Titre
                                    </label>
                                    <input
                                        type="text"
                                        name="title"
                                        value={formData.title}
                                        onChange={handleInputChange}
                                        placeholder="Ex: Sommet atteint"
                                        className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#d4af37]/20 rounded-lg text-[#e8e6e3] focus:border-[#d4af37] outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[#9b9b9d] text-sm mb-2">
                                        <Calendar className="w-4 h-4 inline mr-1" />
                                        Événement
                                    </label>
                                    <select
                                        name="sortie_id"
                                        value={formData.sortie_id}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#d4af37]/20 rounded-lg text-[#e8e6e3] focus:border-[#d4af37] outline-none"
                                    >
                                        <option value="">Sélectionner un événement</option>
                                        {sorties.map(sortie => (
                                            <option key={sortie.id} value={sortie.id}>
                                                {sortie.title} ({sortie.date})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[#9b9b9d] text-sm mb-2">
                                        <Calendar className="w-4 h-4 inline mr-1" />
                                        Date
                                    </label>
                                    <input
                                        type="text"
                                        name="date"
                                        value={formData.date}
                                        onChange={handleInputChange}
                                        placeholder="Mai 2026"
                                        className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#d4af37]/20 rounded-lg text-[#e8e6e3] focus:border-[#d4af37] outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[#9b9b9d] text-sm mb-2">
                                        <LinkIcon className="w-4 h-4 inline mr-1" />
                                        Nom de l'événement
                                    </label>
                                    <input
                                        type="text"
                                        name="event_name"
                                        value={formData.event_name}
                                        onChange={handleInputChange}
                                        placeholder="Ex: Randonnée Alpes"
                                        className="w-full px-4 py-2 bg-[#0a0a0f] border border-[#d4af37]/20 rounded-lg text-[#e8e6e3] focus:border-[#d4af37] outline-none"
                                    />
                                </div>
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
                                    disabled={uploading || !selectedFile}
                                    className="px-6 py-2 bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f] font-semibold rounded-lg hover:shadow-[0_0_20px_rgba(212,175,55,0.3)] transition-all disabled:opacity-50 inline-flex items-center"
                                >
                                    {uploading ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin mr-2" />
                                            Upload en cours...
                                        </>
                                    ) : (
                                        <>
                                            <Upload className="w-5 h-5 mr-2" />
                                            Uploader
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                )}

                {/* Liste des photos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {photos.map((photo, index) => (
                        <motion.div
                            key={photo.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="group relative aspect-square overflow-hidden rounded-xl bg-[#131318] border border-[#d4af37]/20 hover:border-[#d4af37]/50 transition-all"
                        >
                            <ImageWithFallback
                                src={photo.url}
                                alt={photo.title || 'Photo'}
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="absolute bottom-0 left-0 right-0 p-4">
                                    <h3 className="text-white font-semibold mb-1">{photo.title || 'Sans titre'}</h3>
                                    <p className="text-sm text-[#d4af37] mb-2">{photo.event_name || 'Événement'}</p>
                                    <p className="text-xs text-[#9b9b9d] mb-3">{photo.date || 'Date inconnue'}</p>
                                    <button
                                        onClick={() => handleDelete(photo)}
                                        className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors text-sm flex items-center"
                                    >
                                        <Trash2 className="w-4 h-4 mr-1" />
                                        Supprimer
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {photos.length === 0 && !showUploadForm && (
                    <div className="text-center py-16">
                        <ImageIcon className="w-16 h-16 text-[#d4af37]/30 mx-auto mb-4" />
                        <p className="text-[#9b9b9d] text-lg">Aucune photo pour le moment</p>
                        <p className="text-[#6b6b6d] mb-4">Commencez par ajouter des photos</p>
                        <button
                            onClick={() => setShowUploadForm(true)}
                            className="px-6 py-3 bg-[#d4af37] text-[#0a0a0f] rounded-lg hover:bg-[#b8975a] transition-colors inline-flex items-center"
                        >
                            <Plus className="w-5 h-5 mr-2" />
                            Ajouter une photo
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}