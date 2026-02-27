import { motion } from 'motion/react';
import { Calendar, MapPin, Users, Clock, Loader2, Check, X } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { useEffect, useState } from 'react';
import { supabase, getCurrentUser, User } from '../lib/auth';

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
}

interface RsvpStatus {
  [key: string]: 'attending' | 'not_attending' | 'maybe' | null;
}

export function Events() {
  const [sorties, setSorties] = useState<Sortie[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>({});
  const [updatingRsvp, setUpdatingRsvp] = useState<string | null>(null);

  useEffect(() => {
    fetchUser();
    fetchSorties();
  }, []);

  const fetchUser = async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);
  };

  const fetchSorties = async () => {
    try {
      const { data, error } = await supabase
        .from('sorties')
        .select('*')
        .order('date', { ascending: false });

      if (error) throw error;
      setSorties(data || []);

      // Si utilisateur connecté, récupérer ses RSVP
      if (user) {
        await fetchUserRsvps(data || []);
      }
    } catch (error) {
      console.error('Erreur fetchSorties:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserRsvps = async (sortiesList: Sortie[]) => {
    if (!user) return;

    const { data, error } = await supabase
      .from('rsvp')
      .select('sortie_id, status')
      .eq('user_id', user.id)
      .in('sortie_id', sortiesList.map(s => s.id));

    if (error) {
      console.error('Erreur fetchUserRsvps:', error);
      return;
    }

    const statusMap: RsvpStatus = {};
    data?.forEach(rsvp => {
      statusMap[rsvp.sortie_id] = rsvp.status;
    });
    setRsvpStatus(statusMap);
  };

  const handleRSVP = async (sortieId: string, status: 'attending' | 'not_attending' | 'maybe') => {
    if (!user) {
      alert('Veuillez vous connecter pour participer');
      return;
    }

    setUpdatingRsvp(sortieId);
    try {
      // Vérifier si l'utilisateur a déjà un RSVP
      const { data: existing } = await supabase
        .from('rsvp')
        .select('id')
        .eq('sortie_id', sortieId)
        .eq('user_id', user.id)
        .single();

      if (existing) {
        // Mettre à jour
        const { error } = await supabase
          .from('rsvp')
          .update({ status })
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        // Créer
        const { error } = await supabase
          .from('rsvp')
          .insert([{
            sortie_id: sortieId,
            user_id: user.id,
            status
          }]);

        if (error) throw error;
      }

      // Mettre à jour l'état local
      setRsvpStatus(prev => ({ ...prev, [sortieId]: status }));

      // Mettre à jour le compteur de participants
      await updateParticipantsCount(sortieId);
    } catch (error) {
      console.error('Erreur RSVP:', error);
      alert('Erreur lors de l\'inscription');
    } finally {
      setUpdatingRsvp(null);
    }
  };

  const updateParticipantsCount = async (sortieId: string) => {
    // Compter les participants "attending"
    const { count, error } = await supabase
      .from('rsvp')
      .select('*', { count: 'exact', head: true })
      .eq('sortie_id', sortieId)
      .eq('status', 'attending');

    if (error) {
      console.error('Erreur comptage participants:', error);
      return;
    }

    // Mettre à jour la sortie
    await supabase
      .from('sorties')
      .update({ participants: count || 0 })
      .eq('id', sortieId);

    // Mettre à jour l'état local
    setSorties(prev => prev.map(s =>
      s.id === sortieId ? { ...s, participants: count || 0 } : s
    ));
  };

  const handleRemoveRSVP = async (sortieId: string) => {
    if (!user) return;

    setUpdatingRsvp(sortieId);
    try {
      const { error } = await supabase
        .from('rsvp')
        .delete()
        .eq('sortie_id', sortieId)
        .eq('user_id', user.id);

      if (error) throw error;

      setRsvpStatus(prev => {
        const newStatus = { ...prev };
        delete newStatus[sortieId];
        return newStatus;
      });

      await updateParticipantsCount(sortieId);
    } catch (error) {
      console.error('Erreur suppression RSVP:', error);
    } finally {
      setUpdatingRsvp(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-4 lg:p-8 bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#d4af37] animate-spin mx-auto mb-4" />
          <p className="text-[#9b9b9d]">Chargement des événements...</p>
        </div>
      </div>
    );
  }

  const upcomingSorties = sorties.filter(s => s.status === 'upcoming');
  const pastSorties = sorties.filter(s => s.status === 'past');
  const cancelledSorties = sorties.filter(s => s.status === 'cancelled');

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
              Nos Événements
            </span>
          </h1>
          <p className="text-lg text-[#9b9b9d] max-w-2xl mx-auto">
            Découvrez nos sorties trimestrielles passées et à venir
          </p>
        </motion.div>

        {/* Upcoming Events */}
        {upcomingSorties.length > 0 && (
          <section className="mb-16">
            <h2 className="text-2xl font-bold text-[#e8e6e3] mb-6 flex items-center">
              <Clock className="w-6 h-6 mr-2 text-[#d4af37]" />
              Événements à venir
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {upcomingSorties.map((sortie) => (
                <EventCard
                  key={sortie.id}
                  sortie={sortie}
                  user={user}
                  rsvpStatus={rsvpStatus[sortie.id]}
                  updating={updatingRsvp === sortie.id}
                  onRSVP={handleRSVP}
                  onRemoveRSVP={handleRemoveRSVP}
                />
              ))}
            </div>
          </section>
        )}

        {/* Past Events */}
        {pastSorties.length > 0 && (
          <section className="mb-16">
            <h2 className="text-2xl font-bold text-[#e8e6e3] mb-6 flex items-center">
              <Calendar className="w-6 h-6 mr-2 text-[#d4af37]" />
              Événements passés
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {pastSorties.map((sortie) => (
                <EventCard
                  key={sortie.id}
                  sortie={sortie}
                  user={user}
                  rsvpStatus={rsvpStatus[sortie.id]}
                  past
                />
              ))}
            </div>
          </section>
        )}

        {/* Cancelled Events */}
        {cancelledSorties.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold text-[#e8e6e3] mb-6 flex items-center">
              <X className="w-6 h-6 mr-2 text-red-400" />
              Événements annulés
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {cancelledSorties.map((sortie) => (
                <EventCard
                  key={sortie.id}
                  sortie={sortie}
                  user={user}
                  rsvpStatus={rsvpStatus[sortie.id]}
                  cancelled
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

interface EventCardProps {
  sortie: Sortie;
  user: User | null;
  rsvpStatus?: string | null;
  updating?: boolean;
  past?: boolean;
  cancelled?: boolean;
  onRSVP?: (id: string, status: 'attending' | 'not_attending' | 'maybe') => void;
  onRemoveRSVP?: (id: string) => void;
}

function EventCard({
  sortie,
  user,
  rsvpStatus,
  updating,
  past,
  cancelled,
  onRSVP,
  onRemoveRSVP
}: EventCardProps) {
  const isPast = past || cancelled || sortie.status === 'past' || sortie.status === 'cancelled';
  const isUserAttending = rsvpStatus === 'attending';
  const isUserMaybe = rsvpStatus === 'maybe';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={`group bg-[#131318] rounded-2xl border overflow-hidden transition-all ${cancelled
          ? 'border-red-500/20 hover:border-red-500/50'
          : isPast
            ? 'border-[#d4af37]/20 hover:border-[#d4af37]/50'
            : 'border-[#d4af37]/30 hover:border-[#d4af37] hover:shadow-[0_0_30px_rgba(212,175,55,0.2)]'
        }`}
    >
      <div className="relative h-48 overflow-hidden">
        <ImageWithFallback
          src={sortie.image || 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=1080'}
          alt={sortie.title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-transparent to-transparent" />
        <div className="absolute top-4 right-4 flex gap-2">
          {cancelled && (
            <span className="px-3 py-1 rounded-full text-sm font-medium backdrop-blur-md bg-red-500/20 text-red-400 border border-red-500/30">
              Annulé
            </span>
          )}
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium backdrop-blur-md ${cancelled
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : isPast
                  ? 'bg-[#d4af37]/20 text-[#d4af37] border border-[#d4af37]/30'
                  : 'bg-green-500/20 text-green-400 border border-green-500/30'
              }`}
          >
            {sortie.quarter || sortie.date}
          </span>
        </div>

        {/* Badge participant si l'utilisateur est inscrit */}
        {user && isUserAttending && !isPast && (
          <div className="absolute bottom-4 left-4">
            <span className="px-3 py-1 rounded-full text-sm font-medium backdrop-blur-md bg-green-500/20 text-green-400 border border-green-500/30 flex items-center">
              <Check className="w-4 h-4 mr-1" />
              Participant
            </span>
          </div>
        )}
        {user && isUserMaybe && !isPast && (
          <div className="absolute bottom-4 left-4">
            <span className="px-3 py-1 rounded-full text-sm font-medium backdrop-blur-md bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
              Peut-être
            </span>
          </div>
        )}
      </div>
      <div className="p-6">
        <h3 className="text-xl font-bold text-[#e8e6e3] mb-3" style={{ fontFamily: 'Playfair Display, serif' }}>
          {sortie.title}
        </h3>
        <p className="text-[#9b9b9d] mb-4">{sortie.description}</p>
        <div className="space-y-2 text-sm text-[#9b9b9d] mb-4">
          <div className="flex items-center">
            <Calendar className="w-4 h-4 mr-2 text-[#d4af37]" />
            <span>{sortie.date}</span>
          </div>
          {sortie.location && (
            <div className="flex items-center">
              <MapPin className="w-4 h-4 mr-2 text-[#d4af37]" />
              <span>{sortie.location}</span>
            </div>
          )}
          <div className="flex items-center">
            <Users className="w-4 h-4 mr-2 text-[#d4af37]" />
            <span>{sortie.participants} participant{sortie.participants > 1 ? 's' : ''}</span>
          </div>
        </div>

        {/* Boutons RSVP pour les événements à venir */}
        {!isPast && user && onRSVP && onRemoveRSVP && (
          <div className="flex gap-2 mt-4">
            {isUserAttending ? (
              <button
                onClick={() => onRemoveRSVP(sortie.id)}
                disabled={updating}
                className="flex-1 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors disabled:opacity-50"
              >
                {updating ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Annuler ma participation'}
              </button>
            ) : (
              <>
                <button
                  onClick={() => onRSVP(sortie.id, 'attending')}
                  disabled={updating}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors ${isUserMaybe
                      ? 'bg-[#d4af37]/20 text-[#d4af37] hover:bg-[#d4af37]/30'
                      : 'bg-[#d4af37] text-[#0a0a0f] hover:bg-[#b8975a]'
                    } disabled:opacity-50`}
                >
                  {updating ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Participer'}
                </button>
                <button
                  onClick={() => onRSVP(sortie.id, 'maybe')}
                  disabled={updating}
                  className={`px-4 py-2 rounded-lg transition-colors ${isUserMaybe
                      ? 'bg-yellow-500/30 text-yellow-400'
                      : 'bg-[#131318] border border-[#d4af37]/30 text-[#9b9b9d] hover:border-[#d4af37]/50'
                    } disabled:opacity-50`}
                >
                  Peut-être
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}