import { Link } from 'react-router';
import { Calendar, Image, Users, Heart, Target, Sparkles } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';

export function Home() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 text-white">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-32">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full mb-6 shadow-xl">
              <span className="text-4xl font-bold">LLS</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6">
              Le Lien Sacré
            </h1>
            <p className="text-xl sm:text-2xl text-indigo-100 mb-8 max-w-3xl mx-auto">
              Un collectif d'amis et collègues partageant des valeurs communes et renforçant leurs liens à travers des expériences uniques
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/evenements"
                className="inline-flex items-center justify-center px-8 py-3 bg-white text-indigo-700 font-medium rounded-lg hover:bg-indigo-50 transition-colors shadow-lg"
              >
                <Calendar className="w-5 h-5 mr-2" />
                Voir les événements
              </Link>
              <Link
                to="/galerie"
                className="inline-flex items-center justify-center px-8 py-3 bg-white/10 backdrop-blur-sm text-white font-medium rounded-lg hover:bg-white/20 transition-colors border-2 border-white/30"
              >
                <Image className="w-5 h-5 mr-2" />
                Explorer la galerie
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Nos Valeurs</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Les principes qui nous unissent et guident notre collectif
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-6 rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-full mb-4">
                <Heart className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Amitié</h3>
              <p className="text-gray-600">
                Cultiver des relations authentiques et durables basées sur la confiance et le respect mutuel
              </p>
            </div>
            <div className="text-center p-6 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-600 rounded-full mb-4">
                <Target className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Partage</h3>
              <p className="text-gray-600">
                Partager des moments uniques, des expériences enrichissantes et créer des souvenirs mémorables
              </p>
            </div>
            <div className="text-center p-6 rounded-xl bg-gradient-to-br from-pink-50 to-indigo-50 border border-pink-100">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-pink-600 rounded-full mb-4">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Excellence</h3>
              <p className="text-gray-600">
                S'engager à faire vivre des expériences de qualité et à maintenir un esprit de groupe positif
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Events */}
      <section className="py-16 bg-gradient-to-br from-gray-50 to-indigo-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Prochain Événement</h2>
            <p className="text-lg text-gray-600">
              Notre prochaine sortie trimestrielle
            </p>
          </div>
          <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="md:flex">
              <div className="md:w-1/2">
                <ImageWithFallback
                  src="https://images.unsplash.com/photo-1758618131833-70f14f9e869a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0ZWFtJTIwaGlraW5nJTIwbW91bnRhaW5zfGVufDF8fHx8MTc3MTk5NzIwMXww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                  alt="Randonnée en montagne"
                  className="w-full h-64 md:h-full object-cover"
                />
              </div>
              <div className="md:w-1/2 p-8">
                <div className="inline-flex items-center px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm font-medium mb-4">
                  T2 2026
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  Randonnée dans les Alpes
                </h3>
                <p className="text-gray-600 mb-4">
                  Une aventure de deux jours à travers les sentiers alpins, avec hébergement en refuge de montagne.
                </p>
                <div className="space-y-2 text-sm text-gray-500 mb-6">
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span>Mai 2026</span>
                  </div>
                  <div className="flex items-center">
                    <Users className="w-4 h-4 mr-2" />
                    <span>8 participants confirmés</span>
                  </div>
                </div>
                <Link
                  to="/evenements"
                  className="inline-flex items-center justify-center px-6 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Voir les détails
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-indigo-600 mb-2">12</div>
              <div className="text-gray-600">Membres</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-purple-600 mb-2">24</div>
              <div className="text-gray-600">Événements</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-pink-600 mb-2">250+</div>
              <div className="text-gray-600">Photos</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-indigo-600 mb-2">6</div>
              <div className="text-gray-600">Années</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
