import { useEffect, useState } from 'react';
import { ArrowRight, Pause, Play, Sun } from 'lucide-react';
import {
  HERO_MOTION_SCENES,
  ISOL_CONTACT,
  buildWhatsAppUrl,
} from '../data/isolData';

const PROOF_METRICS = [
  {
    value: '+1.500',
    label: 'Clientes atendidos',
    detail: 'Primeira empresa solar do Centro-Sul do Ceará',
  },
  {
    value: 'Até 90%',
    label: 'Redução na conta de luz',
    detail: 'Compensação direto na fatura Enel CE',
  },
  {
    value: '25 anos',
    label: 'Garantia de performance',
    detail: 'Projetos residenciais, comerciais e industriais',
  },
  {
    value: 'Magno Center',
    label: 'Equipe completa em Iguatu',
    detail: 'Engenharia, instalação e pós-venda presencial',
  },
];

const SCENE_DURATION_MS = 7000;

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_MOTION_SCENES.length);
    }, SCENE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeIndex]);

  const currentScene = HERO_MOTION_SCENES[activeIndex] ?? HERO_MOTION_SCENES[0];

  const directWhatsAppHref = buildWhatsAppUrl(
    'Olá, equipe iSol Energia Solar! Gostaria de solicitar um orçamento de energia solar para o meu imóvel.'
  );

  return (
    <section id="inicio" className="bg-white border-b border-slate-200">
      {/* Full-bleed cinematic moving hero backdrop */}
      <div
        className={`relative overflow-hidden bg-[#050E36] text-white ${
          !isPlaying ? 'hero-motion-paused' : ''
        }`}
      >
        {/* Crossfading animated aerial solar scenes */}
        <div className="absolute inset-0" aria-hidden="true">
          {HERO_MOTION_SCENES.map((scene, idx) => {
            const isActive = idx === activeIndex;
            const hasFailed = failedImages[scene.id];
            return (
              <div
                key={scene.id}
                className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${
                  isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0'
                }`}
              >
                {!hasFailed ? (
                  <img
                    src={scene.imageUrl}
                    alt={scene.alt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [scene.id]: true }))
                    }
                    className={`w-full h-full object-cover ${scene.motionClass}`}
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#07144D] via-[#0B228F] to-[#1E3A8A]" />
                )}
              </div>
            );
          })}

          {/* Subtle drifting solar light sheen (compositor-only transform/opacity) */}
          <div
            className="pointer-events-none absolute -inset-y-20 -inset-x-1/4 z-[2] animate-hero-sun"
            style={{
              background:
                'radial-gradient(ellipse 42% 60% at 68% 34%, rgba(245, 145, 30, 0.34), rgba(251, 191, 36, 0.08) 48%, transparent 75%)',
            }}
          />

          {/* Measured contrast scrims guaranteeing WCAG AA/AAA legibility */}
          <div className="absolute inset-0 z-[3] bg-gradient-to-r from-[#050E36]/92 via-[#07144D]/76 to-[#07144D]/35" />
          <div className="absolute inset-0 z-[3] bg-gradient-to-t from-[#050E36]/90 via-transparent to-[#050E36]/40" />
        </div>

        {/* Foreground Hero Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 sm:pt-20 sm:pb-12 lg:pt-24 lg:pb-14">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-amber-300 mb-4 tracking-wide">
              Primeira do Centro-Sul do Ceará · Mais de 1.500 clientes em Iguatu e região
            </p>

            <h1
              className="font-bold tracking-tight text-white leading-[1.08]"
              style={{
                fontSize: 'clamp(2.25rem, 4.3vw, 3.75rem)',
                textWrap: 'balance',
              }}
            >
              Transforme o sol do Ceará em economia real todos os meses.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              Com história consolidada em Iguatu, a iSol atende todas as áreas —
              residencial, comercial e industrial — com equipe completa de engenharia,
              instalação e suporte presencial no Centro da cidade.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#orcamento"
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#07144D] bg-[#F5911E] hover:bg-[#e38112] rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                Simular Economia e Orçamento
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#como-funciona"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm sm:text-base font-semibold text-white bg-white/12 hover:bg-white/20 border border-white/20 rounded-xl backdrop-blur-xs transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Play className="w-4 h-4 text-[#F5911E] fill-[#F5911E]" />
                Ver Simulação Interativa
              </a>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-200">
              <span>
                WhatsApp Orçamentos:{' '}
                <a
                  href={directWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono font-semibold text-amber-300 hover:underline tabular-nums"
                >
                  {ISOL_CONTACT.whatsappDisplay}
                </a>
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-white/30">
                ·
              </span>
              <span>
                Loja:{' '}
                <a
                  href={`tel:${ISOL_CONTACT.storePhoneRaw}`}
                  className="font-mono font-semibold text-white hover:text-amber-300 transition-colors tabular-nums"
                >
                  {ISOL_CONTACT.storePhoneDisplay}
                </a>
              </span>
            </div>
          </div>

          {/* Cinematic Scene Switcher & Motion Control Bar */}
          <div className="mt-12 lg:mt-16 pt-5 border-t border-white/15 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="flex items-start gap-3 max-w-xl">
              <Sun className="w-4 h-4 text-[#F5911E] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs sm:text-sm">
                <span className="font-mono text-amber-300 font-semibold tabular-nums">
                  0{activeIndex + 1} / 0{HERO_MOTION_SCENES.length}
                </span>
                <span aria-hidden="true" className="mx-2 text-white/35">
                  ·
                </span>
                <span className="font-semibold text-white">{currentScene.label}</span>
                <span aria-hidden="true" className="mx-2 text-white/35 hidden sm:inline">
                  —
                </span>
                <span className="text-slate-300 block sm:inline mt-0.5 sm:mt-0">
                  {currentScene.caption}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div
                role="tablist"
                aria-label="Selecionar cena da abertura"
                className="flex items-center gap-2"
              >
                {HERO_MOTION_SCENES.map((scene, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Cena ${idx + 1}: ${scene.label}`}
                      onClick={() => setActiveIndex(idx)}
                      className="group py-2.5 flex flex-col items-start gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 rounded-xs"
                    >
                      <span
                        className={`text-[11px] font-medium transition-colors hidden sm:block whitespace-nowrap ${
                          isActive
                            ? 'text-white'
                            : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      >
                        {scene.label}
                      </span>
                      <span className="relative block w-12 sm:w-20 h-1 rounded-full bg-white/20 overflow-hidden">
                        {isActive && (
                          <span
                            key={`prog-${activeIndex}`}
                            className="absolute inset-0 bg-[#F5911E] animate-hero-progress"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-label={isPlaying ? 'Pausar movimento da abertura' : 'Retomar movimento da abertura'}
                title={isPlaying ? 'Pausar movimento' : 'Retomar movimento'}
                className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 fill-white" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width 4-column proof strip directly beneath the moving hero */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {PROOF_METRICS.map((item) => (
            <div key={item.label} className="space-y-1">
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0B228F] tabular-nums tracking-tight">
                {item.value}
              </p>
              <p className="text-sm font-semibold text-slate-900">{item.label}</p>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
