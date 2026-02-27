import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Image as ImageIcon, X, Loader2 } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { supabase } from '../lib/auth';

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

export function Gallery() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  useEffect(() => {
    fetchPhotos();
  }, []);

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

  if (loading) {
    return (
      <div className="min-h-screen p-4 lg:p-8 bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#d4af37] animate-spin mx-auto mb-4" />
          <p className="text-[#9b9b9d]">Chargement de la galerie...</p>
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
              Galerie Photos
            </span>
          </h1>
          <p className="text-lg text-[#9b9b9d] max-w-2xl mx-auto">
            Nos meilleurs souvenirs en images
          </p>
        </motion.div>

        {/* Gallery Grid */}
        {photos.length === 0 ? (
          <div className="text-center py-16">
            <ImageIcon className="w-16 h-16 text-[#d4af37]/30 mx-auto mb-4" />
            <p className="text-[#9b9b9d] text-lg">Aucune photo pour le moment</p>
            <p className="text-[#6b6b6d]">Les souvenirs seront bientôt partagés</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {photos.map((photo, index) => (
              <motion.div
                key={photo.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="group relative aspect-square overflow-hidden rounded-xl bg-[#131318] border border-[#d4af37]/20 cursor-pointer hover:border-[#d4af37]/50 transition-all"
                onClick={() => setSelectedPhoto(photo)}
              >
                <ImageWithFallback
                  src={photo.url}
                  alt={photo.title || 'Photo'}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                    <h3 className="font-semibold mb-1">{photo.title || 'Sans titre'}</h3>
                    <p className="text-sm text-[#d4af37]">{photo.event_name || 'Événement'}</p>
                    <p className="text-xs text-[#9b9b9d]">{photo.date || 'Date inconnue'}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Lightbox Modal */}
        <AnimatePresence>
          {selectedPhoto && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-[#0a0a0f]/95 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setSelectedPhoto(null)}
            >
              <button
                className="absolute top-4 right-4 text-[#d4af37] hover:text-[#f4e5c3] transition-colors z-10"
                onClick={() => setSelectedPhoto(null)}
              >
                <X className="w-8 h-8" />
              </button>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="max-w-5xl w-full"
                onClick={(e) => e.stopPropagation()}
              >
                <ImageWithFallback
                  src={selectedPhoto.url}
                  alt={selectedPhoto.title || 'Photo'}
                  className="w-full h-auto max-h-[80vh] object-contain rounded-2xl border-2 border-[#d4af37]/30"
                />
                <div className="mt-6 text-center">
                  <h3 className="text-2xl font-bold text-[#e8e6e3] mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
                    {selectedPhoto.title || 'Sans titre'}
                  </h3>
                  <p className="text-[#d4af37] mb-1">{selectedPhoto.event_name || 'Événement'}</p>
                  <p className="text-[#9b9b9d]">{selectedPhoto.date || 'Date inconnue'}</p>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}