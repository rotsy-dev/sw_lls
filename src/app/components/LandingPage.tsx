import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { motion, useScroll, useTransform } from 'motion/react';
import { Sparkles, Users, Calendar, Crown, ArrowRight, Shield, MapPin } from 'lucide-react';
import { GoldParticles } from './GoldParticles';
import { ImageWithFallback } from './figma/ImageWithFallback';

const heroImg = '/hero.jpeg';

export function LandingPage() {
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '50%']);

  useEffect(() => {
    // Countdown to next event (May 2026)
    const targetDate = new Date('2026-03-21').getTime();

    const updateCountdown = () => {
      const now = new Date().getTime();
      const distance = targetDate - now;

      setCountdown({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000),
      });
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-[#e8e6e3] overflow-hidden" style={{ fontFamily: 'Inter, sans-serif' }}>
      <GoldParticles />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <motion.div
          style={{ y }}
          className="absolute inset-0 z-0"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0a0a0f]/80 to-[#0a0a0f]" />
          <ImageWithFallback
            src={heroImg}
            alt="Hero"
            className="w-full h-full object-cover opacity-30 blur-sm"
          />
        </motion.div>

        <div className="relative z-10 text-center px-4 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="mb-6"
          >
            <div className="inline-flex items-center justify-center w-24 h-24 mb-6 relative">
              <div className="absolute inset-0 bg-[#d4af37] rounded-full blur-xl opacity-40 animate-pulse" />
              <div className="relative w-full h-full bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center border-2 border-[#d4af37]/30">
                <Crown className="w-12 h-12 text-[#0a0a0f]" />
              </div>
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-6xl md:text-8xl font-bold mb-6 tracking-tight"
            style={{ fontFamily: 'Playfair Display, serif' }}
          >
            <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
              Le Lien Sacré
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-xl md:text-2xl text-[#9b9b9d] mb-12 max-w-3xl mx-auto"
          >
            Un cercle exclusif d'amis et collègues unis par des valeurs communes,
            cultivant l'excellence à travers des expériences mémorables
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 justify-center mb-16"
          >
            <Link
              to="/login"
              className="group px-8 py-4 bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f] font-semibold rounded-lg hover:shadow-[0_0_30px_rgba(212,175,55,0.5)] transition-all duration-300 flex items-center justify-center"
            >
              Accéder au cercle
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              to="/register"
              className="px-8 py-4 bg-[#1a1a20] text-[#d4af37] font-semibold rounded-lg border-2 border-[#d4af37]/30 hover:border-[#d4af37] transition-all duration-300 flex items-center justify-center"
            >
              Demander une invitation
            </Link>
          </motion.div>

          {/* Countdown */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="inline-block"
          >
            <div className="bg-[#131318]/80 backdrop-blur-md border border-[#d4af37]/20 rounded-2xl p-6">
              <p className="text-sm text-[#d4af37] mb-4 uppercase tracking-wider">Prochaine sortie dans</p>
              <div className="flex gap-4">
                {Object.entries(countdown).map(([unit, value]) => (
                  <div key={unit} className="text-center">
                    <div className="text-3xl md:text-4xl font-bold text-[#d4af37] mb-1">
                      {value.toString().padStart(2, '0')}
                    </div>
                    <div className="text-xs text-[#9b9b9d] uppercase">{unit}</div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
          <a href="https://maps.google.com/?q=Disneyland+Paris"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1 mt-4 hover:text-[#d4af37] transition-colors duration-300 group"
        >
          <MapPin className="w-3 h-3 text-red-500 group-hover:scale-110 transition-transform duration-300" />
          <p className="text-xs text-[#9b9b9d] uppercase tracking-widest group-hover:text-[#d4af37]">Disney Espace - Route Ambohimanga</p>
        </a>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 0.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-6 h-10 border-2 border-[#d4af37]/50 rounded-full flex items-start justify-center p-2"
          >
            <motion.div
              animate={{ opacity: [0, 1, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="w-1.5 h-1.5 bg-[#d4af37] rounded-full"
            />
          </motion.div>
        </motion.div>
      </section>

      {/* Values Section */}
      <section className="relative py-32 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-20"
          >
            <h2 className="text-5xl md:text-6xl font-bold mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>
              <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
                Nos Valeurs
              </span>
            </h2>
            <p className="text-xl text-[#9b9b9d] max-w-2xl mx-auto">
              Les piliers qui forgent notre communauté d'excellence
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: Shield,
                title: 'Exclusivité',
                description: 'Un cercle fermé où chaque membre est soigneusement sélectionné pour ses valeurs et son engagement',
              },
              {
                icon: Sparkles,
                title: 'Excellence',
                description: 'Des expériences uniques et mémorables, conçues pour dépasser les attentes à chaque occasion',
              },
              {
                icon: Users,
                title: 'Fraternité',
                description: 'Des liens authentiques et durables, cultivés à travers le partage et la confiance mutuelle',
              },
            ].map((value, index) => (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: index * 0.2 }}
                className="group relative"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-[#d4af37]/10 to-transparent rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative bg-[#131318] border border-[#d4af37]/20 rounded-2xl p-8 hover:border-[#d4af37]/50 transition-all duration-300">
                  <div className="w-16 h-16 bg-gradient-to-br from-[#d4af37] to-[#b8975a] rounded-full flex items-center justify-center mb-6">
                    <value.icon className="w-8 h-8 text-[#0a0a0f]" />
                  </div>
                  <h3 className="text-2xl font-bold mb-4 text-[#d4af37]" style={{ fontFamily: 'Playfair Display, serif' }}>
                    {value.title}
                  </h3>
                  <p className="text-[#9b9b9d] leading-relaxed">
                    {value.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative py-32 px-4 bg-gradient-to-b from-transparent via-[#131318]/50 to-transparent">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { value: '12', label: 'Membres d\'élite' },
              { value: '24', label: 'Sorties exclusives' },
              { value: '6+', label: 'Années de tradition' },
              { value: '100%', label: 'Satisfaction' },
            ].map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="text-center"
              >
                <div className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
                  {stat.value}
                </div>
                <div className="text-[#9b9b9d] uppercase tracking-wider text-sm">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-32 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>
              <span className="bg-gradient-to-r from-[#f4e5c3] via-[#d4af37] to-[#b8975a] bg-clip-text text-transparent">
                Rejoignez le cercle
              </span>
            </h2>
            <p className="text-xl text-[#9b9b9d] mb-12">
              L'accès au Lien Sacré est réservé à ceux qui partagent nos valeurs d'excellence et d'authenticité
            </p>
            <Link
              to="/register"
              className="inline-flex items-center px-12 py-5 bg-gradient-to-r from-[#d4af37] to-[#b8975a] text-[#0a0a0f] font-bold rounded-lg text-lg hover:shadow-[0_0_50px_rgba(212,175,55,0.6)] transition-all duration-300"
            >
              Demander votre invitation
              <ArrowRight className="ml-3 w-6 h-6" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-[#d4af37]/20 py-12 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center mb-4">
            <Crown className="w-6 h-6 text-[#d4af37] mr-2" />
            <span className="font-bold text-lg" style={{ fontFamily: 'Playfair Display, serif' }}>
              Le Lien Sacré
            </span>
          </div>
          <p className="text-[#9b9b9d] text-sm">
            © 2026 LLS – Le Lien Sacré. Une communauté d'excellence.
          </p>
        </div>
      </footer>
    </div>
  );
}
