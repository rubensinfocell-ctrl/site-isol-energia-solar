import { useEffect, useState } from 'react';
import { ExternalLink, Gamepad2, X } from 'lucide-react';

const RIVER_RAID_URL = 'https://river-raid-1.ai.studio';

export function RiverRaidBanner() {
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [modalOpen]);

  return (
    <>
      <div
        role="region"
        aria-label="Destaque interativo River Raid Energia Solar"
        className="bg-[#F5911E] text-[#07144D] border-b border-[#D97706]/30"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-2">
          <div className="flex items-center gap-2.5 text-center sm:text-left">
            <Gamepad2
              className="w-4 h-4 text-[#0B228F] shrink-0 hidden sm:block"
              aria-hidden="true"
            />
            <p className="text-xs sm:text-sm font-medium text-[#07144D] leading-snug">
              Recordar é viver — Jogue o clássico{' '}
              <span className="font-bold text-[#07144D]">
                River Raid em versão Energia Solar
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs sm:text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#07144D] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07144D] cursor-pointer"
          >
            Jogar Agora
          </button>
        </div>
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="river-raid-modal-title"
          className="fixed inset-0 z-50 flex flex-col bg-slate-950"
        >
          <div className="h-14 px-4 sm:px-6 bg-[#07144D] border-b border-white/15 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <Gamepad2
                className="w-5 h-5 text-[#F5911E] shrink-0"
                aria-hidden="true"
              />
              <h2
                id="river-raid-modal-title"
                className="text-sm sm:text-base font-semibold text-white truncate"
              >
                River Raid — Versão Energia Solar
              </h2>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <a
                href={RIVER_RAID_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:text-white bg-white/10 hover:bg-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Abrir em nova aba</span>
              </a>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar jogo"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#07144D] bg-[#F5911E] hover:bg-[#e38112] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                Fechar
              </button>
            </div>
          </div>

          <iframe
            src={RIVER_RAID_URL}
            title="River Raid em versão Energia Solar"
            className="w-full flex-1 border-0 bg-slate-950"
            allow="autoplay; fullscreen; gamepad"
            allowFullScreen
          />
        </div>
      )}
    </>
  );
}
