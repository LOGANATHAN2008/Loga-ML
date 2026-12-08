import { ArrowUp, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSettings } from '../../context/SettingsContext';
import SupportChatbot from '../ui/SupportChatbot';

export default function FloatingActions() {
  const [showTop, setShowTop] = useState(false);
  const features = useSettings('features');
  const nav = useSettings('navigation');
  const site = useSettings('site');

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const whatsappEnabled =
    features?.whatsappButton !== false && nav?.floatingWhatsapp?.enabled !== false;
  const waRaw = (site?.contact?.whatsapp || '917010123479').replace(/\D/g, '');
  const waHref = `https://wa.me/${waRaw.length === 10 ? `91${waRaw}` : waRaw}?text=${encodeURIComponent(
    nav?.floatingWhatsapp?.message ||
      `Hi ${site?.owner || 'Loganathan M'}, I visited ${site?.brand || 'Loga ML'} and would like to discuss a website project.`
  )}`;

  return (
    <>
      {showTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          className="fixed bottom-5 left-5 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-blue-200 bg-white/95 text-blue-600 shadow-card backdrop-blur hover:border-blue-500 hover:shadow-gold-glow"
        >
          <ArrowUp size={20} />
        </button>
      )}

      {whatsappEnabled && features?.liveChat === false && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg hover:bg-emerald-700"
        >
          <MessageCircle size={24} />
        </a>
      )}

      {features?.liveChat !== false && <SupportChatbot />}
    </>
  );
}
