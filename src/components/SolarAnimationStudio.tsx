import { useEffect, useMemo, useRef, useState, FormEvent } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Sun,
  Cloud,
  Moon,
  Plus,
  X,
  Trash2,
  Home,
  Store,
  Film,
  Power,
  FileText,
} from 'lucide-react';
import { INITIAL_VIDEOS, SolarVideoPost } from '../data/isolData';
import { EnelBillVideoPlayer } from './EnelBillVideoPlayer';
import { useFirebase } from '../context/FirebaseContext';

type BuildingMode = 'residencial' | 'comercial' | 'fatura';
type WeatherMode = 'sunny' | 'cloudy' | 'night';
type StageId = 'paineis' | 'inversor' | 'quadro' | 'rede';

interface ApplianceState {
  ac: boolean;
  fridge: boolean;
  tv: boolean;
  laundry: boolean;
}

interface CommercialApplianceState {
  cooling: boolean;
  hvac: boolean;
  lighting: boolean;
}

interface StageInfo {
  id: StageId;
  index: string;
  title: string;
  shortTitle: string;
  description: (
    mode: BuildingMode,
    isExporting: boolean,
    isNight: boolean,
    generationKw: number,
    consumptionKw: number
  ) => string;
}

const STAGES: StageInfo[] = [
  {
    id: 'paineis',
    index: '01',
    title: '01. Painéis Solares no Telhado',
    shortTitle: '01. Painéis',
    description: (_mode, _isExporting, isNight, gen) =>
      isNight
        ? 'À noite os painéis descansam. Tudo o que você ligou em casa continua funcionando normalmente com os créditos que sobraram durante o dia.'
        : `Os módulos no telhado captam a luz do sol de Iguatu (gerando ${gen
            .toFixed(2)
            .replace('.', ',')} kW agora) e enviam a energia em Corrente Contínua direto para o inversor dentro do imóvel.`,
  },
  {
    id: 'inversor',
    index: '02',
    title: '02. Inversor Instalado Dentro do Imóvel',
    shortTitle: '02. Inversor Interno',
    description: (mode, _isExporting, isNight) =>
      isNight
        ? 'Instalado em área protegida dentro do imóvel, o inversor entra em repouso à noite e religa sozinho logo ao nascer do sol.'
        : mode === 'residencial'
        ? 'O inversor fica instalado em uma parede interna protegida da casa, convertendo a energia solar para 220V pronta para alimentar imediatamente seus eletrodomésticos.'
        : 'Instalado na sala técnica interna da empresa, o inversor converte e sincroniza a energia solar para alimentar diretamente os equipamentos comerciais.',
  },
  {
    id: 'quadro',
    index: '03',
    title: '03. Energia Direto nos Eletrodomésticos',
    shortTitle: '03. Uso Direto',
    description: (mode, isExporting, isNight, gen, cons) =>
      isNight
        ? `Sem sol agora, o quadro elétrico puxa ${cons
            .toFixed(2)
            .replace('.', ',')} kW da rede usando os créditos solares acumulados durante o dia, sem nenhuma interrupção.`
        : isExporting
        ? `A energia do inversor vai primeiro direto para os ${
            mode === 'residencial'
              ? 'eletrodomésticos ligados na casa'
              : 'equipamentos em operação no comércio'
          } (${cons.toFixed(2).replace('.', ',')} kW usados na hora, sem passar pela cobrança da Enel!).`
        : `Os ${gen
            .toFixed(2)
            .replace('.', ',')} kW gerados agora vão 100% direto para o consumo interno, e a rede Enel apenas complementa a diferença.`,
  },
  {
    id: 'rede',
    index: '04',
    title: '04. Sobra no Medidor Enel (Créditos)',
    shortTitle: '04. Medidor Enel',
    description: (_mode, isExporting, isNight, gen, cons) =>
      isNight
        ? 'O medidor bidirecional da Enel devolve a energia para o imóvel descontando dos créditos que você gerou durante o dia — sem precisar de baterias.'
        : isExporting
        ? `Os ${(gen - cons)
            .toFixed(2)
            .replace('.', ',')} kW que sobraram após abastecer o imóvel passam pelo medidor bidirecional da Enel e viram créditos de energia válidos por até 60 meses.`
        : 'Quando o consumo momentâneo supera o sol do instante, o medidor bidirecional puxa automaticamente o complemento da rede da Enel.',
  },
];

function extractYouTubeEmbed(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith('/embed/')) return url;
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function formatHour(h: number): string {
  const whole = Math.floor(h);
  const mins = Math.round((h - whole) * 60);
  const adjustedH = mins === 60 ? whole + 1 : whole;
  const adjustedM = mins === 60 ? 0 : mins;
  return `${String(adjustedH).padStart(2, '0')}:${String(adjustedM).padStart(2, '0')}`;
}

export function SolarAnimationStudio() {
  const [mode, setMode] = useState<BuildingMode>('residencial');
  const [weather, setWeather] = useState<WeatherMode>('sunny');
  const [hour, setHour] = useState<number>(11.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeStage, setActiveStage] = useState<StageId>('quadro');
  const [resAcCount, setResAcCount] = useState<number>(1);

  // Interactive appliances inside the cutaway house/store
  const [resAppliances, setResAppliances] = useState<ApplianceState>({
    ac: true,
    fridge: true,
    tv: true,
    laundry: false,
  });

  const [comAppliances, setComAppliances] = useState<CommercialApplianceState>({
    cooling: true,
    hvac: true,
    lighting: true,
  });

  const { isAdmin, cloudVideos, createVideo, deleteVideo } = useFirebase();

  const videos = useMemo<SolarVideoPost[]>(
    () => [...cloudVideos, ...INITIAL_VIDEOS],
    [cloudVideos]
  );

  const [activeVideoId, setActiveVideoId] = useState<string>('vid-1');
  const [showPublishModal, setShowPublishModal] = useState(false);
  const videoStageRef = useRef<HTMLDivElement | null>(null);

  // Publish video form states
  const [vidTitle, setVidTitle] = useState('');
  const [vidCategory, setVidCategory] = useState<'Residencial' | 'Comercial' | 'Educativo'>('Residencial');
  const [vidType, setVidType] = useState<'interactive' | 'youtube'>('youtube');
  const [vidUrl, setVidUrl] = useState('');
  const [vidScenarioMode, setVidScenarioMode] = useState<BuildingMode>('residencial');
  const [vidDescription, setVidDescription] = useState('');
  const [vidSubmitting, setVidSubmitting] = useState(false);
  const [vidError, setVidError] = useState('');

  const activeVideo = useMemo(
    () => videos.find((v) => v.id === activeVideoId) ?? videos[0],
    [videos, activeVideoId]
  );

  // Advance simulated clock while playing in interactive mode
  useEffect(() => {
    if (!isPlaying || activeVideo?.type !== 'interactive') return;
    const interval = window.setInterval(() => {
      setHour((prev) => {
        const next = prev + 0.06;
        if (next >= 22) return 6;
        return Number(next.toFixed(2));
      });
    }, 95);
    return () => window.clearInterval(interval);
  }, [isPlaying, activeVideo?.type]);

  const effectiveIsNight = weather === 'night' || hour < 6.2 || hour >= 18.2;

  // Compute realistic solar generation, direct appliance usage, and surplus credits to Enel
  const telemetry = useMemo(() => {
    const peakCapacity = mode === 'residencial' ? 5.5 : 32.0; // kWp
    let sunFactor = 0;
    if (!effectiveIsNight) {
      const normalized = Math.max(0, Math.min(1, (hour - 6) / 12));
      sunFactor = Math.sin(normalized * Math.PI);
      if (weather === 'cloudy') sunFactor *= 0.42;
    }

    const generationKw = Number((peakCapacity * 0.88 * sunFactor).toFixed(2));

    let consumptionKw = 0;
    if (mode === 'residencial') {
      if (resAppliances.ac) consumptionKw += 1.05;
      if (resAppliances.fridge) consumptionKw += 0.35;
      if (resAppliances.tv) consumptionKw += 0.25;
      if (resAppliances.laundry) consumptionKw += 1.35;
      // Small standby base load (Wi-Fi, chargers)
      consumptionKw += 0.1;
    } else {
      if (comAppliances.cooling) consumptionKw += 6.8;
      if (comAppliances.hvac) consumptionKw += 5.4;
      if (comAppliances.lighting) consumptionKw += 2.6;
      consumptionKw += 0.4;
    }
    consumptionKw = Number(consumptionKw.toFixed(2));

    const directSolarToHomeKw = Number(
      Math.min(generationKw, consumptionKw).toFixed(2)
    );
    const netGridKw = Number((generationKw - consumptionKw).toFixed(2));
    const isExporting = netGridKw > 0.05;
    const isImporting = netGridKw < -0.05;

    // Estimate cumulative daily credits generated up to current hour
    const dayProgress = Math.max(0, Math.min(1, (hour - 6) / 12));
    const totalDayCreditsBase = mode === 'residencial' ? 14.8 : 68.0;
    const weatherMult = weather === 'cloudy' ? 0.48 : 1;
    const creditsBankKwh = Number(
      (
        totalDayCreditsBase *
        weatherMult *
        (hour >= 18 ? Math.max(0.45, 1 - (hour - 18) * 0.12) : dayProgress)
      ).toFixed(1)
    );

    const dailyKwh = mode === 'residencial' ? 23.5 : 142.0;
    const dailySavingsBrl = Math.round(dailyKwh * weatherMult * 0.9);

    return {
      peakCapacity,
      sunFactor,
      generationKw,
      consumptionKw,
      directSolarToHomeKw,
      netGridKw,
      isExporting,
      isImporting,
      creditsBankKwh,
      dailySavingsBrl,
    };
  }, [mode, weather, hour, effectiveIsNight, resAppliances, comAppliances]);

  const skyColors = useMemo(() => {
    if (effectiveIsNight) {
      return { top: '#050B24', bottom: '#0E1F5C', starsOpacity: 0.9 };
    }
    if (weather === 'cloudy') {
      return { top: '#334155', bottom: '#64748B', starsOpacity: 0 };
    }
    if (hour < 8 || hour > 16.5) {
      return { top: '#1E3A8A', bottom: '#EA8C38', starsOpacity: 0.1 };
    }
    return { top: '#0B2E8A', bottom: '#38BDF8', starsOpacity: 0 };
  }, [hour, weather, effectiveIsNight]);

  const sunPos = useMemo(() => {
    const progress = Math.max(0, Math.min(1, (hour - 6) / 12));
    const x = 96 + progress * 460;
    const y = 104 - Math.sin(progress * Math.PI) * 68;
    return { x, y, visible: !effectiveIsNight };
  }, [hour, effectiveIsNight]);

  const currentStageInfo =
    STAGES.find((s) => s.id === activeStage) ?? STAGES[0];

  function handleSelectVideo(video: SolarVideoPost) {
    setActiveVideoId(video.id);
    if (video.type === 'interactive') {
      if (video.scenarioMode) setMode(video.scenarioMode);
      if (video.weather) setWeather(video.weather);
      if (typeof video.startHour === 'number') setHour(video.startHour);
      setIsPlaying(video.weather !== 'night');
    } else {
      setIsPlaying(false);
    }
    videoStageRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }

  function handleWeatherChange(next: WeatherMode) {
    setWeather(next);
    if (next === 'night') {
      setHour(20);
      setIsPlaying(false);
    } else if (hour < 7 || hour > 17.5) {
      setHour(12);
    }
  }

  async function handlePublishVideo(e: FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setVidError('');

    if (!vidTitle.trim() || !vidDescription.trim()) {
      setVidError('Preencha o título e a descrição do vídeo.');
      return;
    }

    let embedUrl = '';
    if (vidType === 'youtube') {
      const parsed = extractYouTubeEmbed(vidUrl.trim());
      if (!parsed) {
        setVidError(
          'Informe um link válido do YouTube (ex: https://www.youtube.com/watch?v=... ou https://youtu.be/...).'
        );
        return;
      }
      embedUrl = parsed;
    }

    const monthYear = new Date().toLocaleDateString('pt-BR', {
      month: 'short',
      year: 'numeric',
    });

    const scenarioLabel =
      vidScenarioMode === 'residencial'
        ? 'Residência'
        : vidScenarioMode === 'comercial'
        ? 'Comércio'
        : 'Conta Enel Ceará';

    setVidSubmitting(true);
    try {
      const newId = await createVideo({
        title: vidTitle.trim(),
        subtitle:
          vidType === 'interactive'
            ? `Simulação interativa (${scenarioLabel})`
            : 'Vídeo explicativo publicado',
        category: vidCategory,
        durationLabel: vidType === 'interactive' ? 'Interativo' : 'Vídeo',
        publishedDate: monthYear.charAt(0).toUpperCase() + monthYear.slice(1),
        type: vidType,
        scenarioMode: vidType === 'interactive' ? vidScenarioMode : undefined,
        videoUrl: embedUrl || undefined,
        description: vidDescription.trim(),
      });

      setActiveVideoId(newId);
      if (vidType === 'interactive') {
        setMode(vidScenarioMode);
        setWeather('sunny');
        setHour(12);
        setIsPlaying(true);
      }
      setVidTitle('');
      setVidUrl('');
      setVidDescription('');
      setShowPublishModal(false);
    } catch {
      setVidError('Não foi possível publicar o vídeo na nuvem. Verifique seu login de administrador.');
    } finally {
      setVidSubmitting(false);
    }
  }

  async function handleDeleteCustomVideo(id: string) {
    if (!isAdmin) return;
    try {
      await deleteVideo(id);
      if (activeVideoId === id) {
        setActiveVideoId('vid-1');
      }
    } catch {
      // handled in FirebaseContext
    }
  }

  const youtubeEmbedSrc =
    activeVideo?.type === 'youtube' && activeVideo.videoUrl
      ? activeVideo.videoUrl
      : null;

  const localVideoSrc =
    activeVideo?.type === 'video' && activeVideo.videoUrl
      ? activeVideo.videoUrl
      : null;

  const isExternalOrLocalVideo = Boolean(youtubeEmbedSrc || localVideoSrc);

  // Color of interior power lines going directly to appliances:
  // Cyan-blue when fed directly by solar, warm amber when fed by Enel credits at night
  const interiorPowerColor =
    telemetry.generationKw > 0.15 ? '#38BDF8' : '#FBBF24';

  return (
    <section
      id="como-funciona"
      className="py-16 lg:py-24 bg-[#07144D] text-white border-b border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-amber-300 mb-2">
              Simulador e Vídeos Interativos
            </p>
            <h2
              className="text-3xl sm:text-4xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Veja por dentro como a energia solar abastece seu imóvel e gera créditos
            </h2>
            <p className="mt-3 text-base text-slate-300 leading-relaxed">
              Acompanhe os painéis no telhado ligados ao inversor dentro do imóvel:
              a energia gerada vai primeiro direto para os eletrodomésticos ligados, e
              toda a sobra segue para o medidor da Enel gerando créditos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              role="group"
              aria-label="Selecionar tipo de imóvel na animação"
              className="inline-flex items-center p-1 bg-white/10 rounded-xl border border-white/15"
            >
              <button
                type="button"
                onClick={() => {
                  setMode('residencial');
                  setActiveVideoId('vid-1');
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'residencial' && activeVideo?.type === 'interactive'
                    ? 'bg-white text-[#07144D]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Home className="w-4 h-4" />
                Residência
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('comercial');
                  setActiveVideoId('vid-2');
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'comercial' && activeVideo?.type === 'interactive'
                    ? 'bg-white text-[#07144D]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Store className="w-4 h-4" />
                Comércio
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('fatura');
                  setActiveVideoId('vid-4');
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'fatura' && activeVideo?.type === 'interactive'
                    ? 'bg-white text-[#07144D]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4" />
                Conta Enel CE
              </button>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowPublishModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#07144D] bg-[#F5911E] hover:bg-[#e38112] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Publicar Vídeo
              </button>
            )}
          </div>
        </div>

        {/* Main Interactive Video Stage */}
        <div ref={videoStageRef} className="scroll-mt-24">
        {mode === 'fatura' && !isExternalOrLocalVideo ? (
          <EnelBillVideoPlayer />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 flex flex-col rounded-2xl overflow-hidden bg-slate-950 border border-white/15">
            {youtubeEmbedSrc ? (
              <div className="relative w-full aspect-video bg-black">
                <iframe
                  src={youtubeEmbedSrc}
                  title={activeVideo.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : localVideoSrc ? (
              <div className="flex flex-col h-full justify-between bg-slate-950">
                <div className="relative w-full flex-1 min-h-[380px] sm:min-h-[460px] flex items-center justify-center bg-gradient-to-b from-[#07144D] via-slate-950 to-slate-950 p-3 sm:p-5">
                  <video
                    key={localVideoSrc}
                    src={localVideoSrc}
                    controls
                    autoPlay
                    playsInline
                    preload="metadata"
                    className="w-full max-h-[500px] rounded-xl bg-black object-contain shadow-2xl"
                  >
                    Seu navegador não suporta a reprodução deste vídeo.
                  </video>
                </div>
                <div className="px-4 sm:px-5 py-3.5 bg-slate-900 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-amber-300">
                      {activeVideo.subtitle} · {activeVideo.durationLabel}
                    </p>
                    <p className="text-sm font-semibold text-white truncate">
                      {activeVideo.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('residencial');
                      setActiveVideoId('vid-1');
                      setIsPlaying(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-white/10 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Voltar para simulação interativa
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Architectural Cutaway SVG Cinema */}
                <div className="relative w-full aspect-[16/9.2] select-none overflow-hidden">
                  <svg
                    viewBox="0 0 800 460"
                    className="w-full h-full block"
                    role="img"
                    aria-label={`Corte interno interativo mostrando painéis solares no telhado, inversor dentro do imóvel, energia indo direto aos eletrodomésticos em uso e excedente gerando créditos no medidor Enel`}
                  >
                    <defs>
                      <linearGradient id="isolSkyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={skyColors.top} />
                        <stop offset="100%" stopColor={skyColors.bottom} />
                      </linearGradient>
                      <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#FDE047" stopOpacity="1" />
                        <stop offset="50%" stopColor="#F5911E" stopOpacity="0.65" />
                        <stop offset="100%" stopColor="#F5911E" stopOpacity="0" />
                      </radialGradient>
                      <linearGradient id="panelSurface" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#0F2C8C" />
                        <stop offset="100%" stopColor="#1E40AF" />
                      </linearGradient>
                      <linearGradient id="interiorWall" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={effectiveIsNight ? '#1E293B' : '#F8FAFC'} />
                        <stop offset="100%" stopColor={effectiveIsNight ? '#0F172A' : '#E2E8F0'} />
                      </linearGradient>
                      <linearGradient id="techRoomWall" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={effectiveIsNight ? '#172554' : '#EFF6FF'} />
                        <stop offset="100%" stopColor={effectiveIsNight ? '#0F172A' : '#DBEAFE'} />
                      </linearGradient>
                    </defs>

                    {/* Sky Backdrop */}
                    <rect x="0" y="0" width="800" height="370" fill="url(#isolSkyGrad)" />

                    {/* Night Stars */}
                    {skyColors.starsOpacity > 0 && (
                      <g opacity={skyColors.starsOpacity} fill="#FFFFFF">
                        <circle cx="88" cy="40" r="1.4" />
                        <circle cx="170" cy="68" r="1.1" />
                        <circle cx="265" cy="34" r="1.5" />
                        <circle cx="400" cy="50" r="1.2" />
                        <circle cx="515" cy="38" r="1.5" />
                        <circle cx="628" cy="64" r="1.3" />
                        <circle cx="715" cy="42" r="1.6" />
                      </g>
                    )}

                    {/* Sun or Moon */}
                    {sunPos.visible ? (
                      <g transform={`translate(${sunPos.x}, ${sunPos.y})`}>
                        <circle
                          cx="0"
                          cy="0"
                          r={weather === 'cloudy' ? 28 : 46}
                          fill="url(#sunGlow)"
                          opacity={weather === 'cloudy' ? 0.5 : 0.92}
                        />
                        <circle cx="0" cy="0" r="17" fill="#FDE047" />
                      </g>
                    ) : (
                      <g transform="translate(650, 62)">
                        <circle cx="0" cy="0" r="18" fill="#E2E8F0" />
                        <circle cx="7" cy="-4" r="15" fill={skyColors.top} />
                      </g>
                    )}

                    {/* Animated Sunlight Rays hitting the Solar Panels */}
                    {sunPos.visible && telemetry.generationKw > 0.2 && (
                      <g
                        stroke="#FDE047"
                        strokeWidth={weather === 'cloudy' ? 1.5 : 2.3}
                        strokeDasharray="6 9"
                        opacity={weather === 'cloudy' ? 0.35 : 0.78}
                        className="animate-energy-flow"
                      >
                        <line x1={sunPos.x} y1={sunPos.y + 12} x2="220" y2="155" />
                        <line x1={sunPos.x} y1={sunPos.y + 12} x2="310" y2="138" />
                        <line x1={sunPos.x} y1={sunPos.y + 12} x2="405" y2="155" />
                      </g>
                    )}

                    {/* Clouds in cloudy mode */}
                    {weather === 'cloudy' && (
                      <g fill="#CBD5E1" opacity="0.86">
                        <ellipse cx="215" cy="70" rx="50" ry="18" />
                        <ellipse cx="246" cy="60" rx="32" ry="16" />
                        <ellipse cx="520" cy="80" rx="58" ry="19" />
                        <ellipse cx="552" cy="69" rx="34" ry="15" />
                      </g>
                    )}

                    {/* Horizon & Ground */}
                    <path
                      d="M0 356 Q160 326 320 348 T640 340 T800 350 L800 374 L0 374 Z"
                      fill={effectiveIsNight ? '#0B1739' : '#1E3A5F'}
                      opacity="0.4"
                    />
                    <rect
                      x="0"
                      y="368"
                      width="800"
                      height="92"
                      fill={effectiveIsNight ? '#0A1228' : '#1E293B'}
                    />
                    <line x1="0" y1="368" x2="800" y2="368" stroke="#334155" strokeWidth="2" />

                    {/* ============================================================
                        CUTAWAY BUILDING INTERIOR (RESIDENTIAL OR COMMERCIAL)
                       ============================================================ */}
                    {mode === 'residencial' ? (
                      <g>
                        {/* Sloped Roof */}
                        <polygon
                          points="26,202 310,104 594,202"
                          fill="#334155"
                          stroke="#64748B"
                          strokeWidth="2"
                        />

                        {/* Stage 01: Solar Panels Array on Roof */}
                        <g
                          onClick={() => setActiveStage('paineis')}
                          className="cursor-pointer"
                        >
                          <polygon
                            points="132,175 310,114 488,175 470,192 150,192"
                            fill="url(#panelSurface)"
                            stroke={activeStage === 'paineis' ? '#F5911E' : '#93C5FD'}
                            strokeWidth={activeStage === 'paineis' ? 3.2 : 1.6}
                          />
                          {/* Cell grid lines */}
                          <line x1="220" y1="145" x2="220" y2="191" stroke="#60A5FA" strokeWidth="1" opacity="0.65" />
                          <line x1="310" y1="115" x2="310" y2="191" stroke="#60A5FA" strokeWidth="1" opacity="0.65" />
                          <line x1="400" y1="145" x2="400" y2="191" stroke="#60A5FA" strokeWidth="1" opacity="0.65" />
                          <line x1="168" y1="168" x2="452" y2="168" stroke="#60A5FA" strokeWidth="1" opacity="0.65" />
                        </g>

                        {/* Interior Cutaway Shell (3 Rooms) */}
                        <rect
                          x="44"
                          y="200"
                          width="532"
                          height="168"
                          fill="url(#interiorWall)"
                          stroke="#475569"
                          strokeWidth="3"
                        />
                        {/* Technical Room (Right interior room housing Inverter + Quadro) */}
                        <rect
                          x="412"
                          y="202"
                          width="162"
                          height="164"
                          fill="url(#techRoomWall)"
                        />
                        {/* Interior Partition Walls */}
                        <line x1="228" y1="200" x2="228" y2="368" stroke="#94A3B8" strokeWidth="2.5" />
                        <line x1="412" y1="200" x2="412" y2="368" stroke="#94A3B8" strokeWidth="2.5" />

                        {/* Room Header Labels */}
                        <text x="136" y="359" textAnchor="middle" fill={effectiveIsNight ? '#94A3B8' : '#475569'} fontSize="10" fontWeight="700">
                          SALA / QUARTO
                        </text>
                        <text x="320" y="359" textAnchor="middle" fill={effectiveIsNight ? '#94A3B8' : '#475569'} fontSize="10" fontWeight="700">
                          COZINHA / SERVIÇO
                        </text>
                        <text x="493" y="359" textAnchor="middle" fill={effectiveIsNight ? '#93C5FD' : '#0B228F'} fontSize="10" fontWeight="700">
                          INVERSOR DENTRO DA CASA
                        </text>

                        {/* --- ROOM 1: AC 12.000 BTUs + TV + LAMP --- */}
                        {/* Ceiling Lamp */}
                        <g>
                          <line x1="184" y1="202" x2="184" y2="218" stroke="#64748B" strokeWidth="2" />
                          <circle
                            cx="184"
                            cy="223"
                            r="7"
                            fill={resAppliances.tv ? '#FDE047' : '#64748B'}
                          />
                          {resAppliances.tv && (
                            <polygon
                              points="178,229 190,229 212,276 156,276"
                              fill="#FDE047"
                              opacity="0.18"
                            />
                          )}
                        </g>

                        {/* Ar-Condicionado Inverter 12.000 BTUs */}
                        <g
                          onClick={() =>
                            setResAppliances((p) => ({ ...p, ac: !p.ac }))
                          }
                          className="cursor-pointer"
                        >
                          <rect
                            x="64"
                            y="224"
                            width="84"
                            height="25"
                            rx="5"
                            fill="#FFFFFF"
                            stroke={resAppliances.ac ? '#0EA5E9' : '#94A3B8'}
                            strokeWidth={resAppliances.ac ? 2 : 1.5}
                          />
                          <line x1="72" y1="242" x2="140" y2="242" stroke="#94A3B8" strokeWidth="1.5" />
                          <circle cx="136" cy="233" r="2.5" fill={resAppliances.ac ? '#22C55E' : '#CBD5E1'} />
                          <text x="102" y="236" textAnchor="middle" fill="#334155" fontSize="8" fontWeight="700">
                            AR 12.000 BTUs
                          </text>
                          {/* Cool air streams when AC is ON */}
                          {resAppliances.ac && (
                            <g stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="4 4" className="animate-energy-flow">
                              <line x1="80" y1="252" x2="72" y2="270" />
                              <line x1="106" y1="252" x2="106" y2="272" />
                              <line x1="132" y1="252" x2="140" y2="270" />
                            </g>
                          )}
                        </g>

                        {/* TV LED */}
                        <g
                          onClick={() =>
                            setResAppliances((p) => ({ ...p, tv: !p.tv }))
                          }
                          className="cursor-pointer"
                        >
                          <rect
                            x="66"
                            y="292"
                            width="74"
                            height="44"
                            rx="4"
                            fill="#0F172A"
                            stroke={resAppliances.tv ? '#38BDF8' : '#64748B'}
                            strokeWidth="2"
                          />
                          <rect
                            x="71"
                            y="297"
                            width="64"
                            height="34"
                            rx="2"
                            fill={resAppliances.tv ? '#1D4ED8' : '#1E293B'}
                          />
                          <text x="103" y="317" textAnchor="middle" fill={resAppliances.tv ? '#E0F2FE' : '#64748B'} fontSize="8.5" fontWeight="700">
                            {resAppliances.tv ? 'TV LIGADA' : 'TV OFF'}
                          </text>
                          <rect x="92" y="336" width="22" height="5" fill="#475569" />
                          <rect x="80" y="341" width="46" height="4" rx="1" fill="#475569" />
                        </g>

                        {/* --- ROOM 2: GELADEIRA + MÁQUINA DE LAVAR --- */}
                        {/* Geladeira */}
                        <g
                          onClick={() =>
                            setResAppliances((p) => ({ ...p, fridge: !p.fridge }))
                          }
                          className="cursor-pointer"
                        >
                          <rect
                            x="248"
                            y="246"
                            width="58"
                            height="99"
                            rx="5"
                            fill="#FFFFFF"
                            stroke={resAppliances.fridge ? '#38BDF8' : '#94A3B8'}
                            strokeWidth="2"
                          />
                          <line x1="248" y1="286" x2="306" y2="286" stroke="#CBD5E1" strokeWidth="2" />
                          <rect x="296" y="258" width="4" height="18" rx="1.5" fill="#64748B" />
                          <rect x="296" y="298" width="4" height="24" rx="1.5" fill="#64748B" />
                          <circle cx="262" cy="260" r="3" fill={resAppliances.fridge ? '#22C55E' : '#CBD5E1'} />
                          <text x="277" y="318" textAnchor="middle" fill="#334155" fontSize="8" fontWeight="700">
                            GELADEIRA
                          </text>
                        </g>

                        {/* Máquina de Lavar */}
                        <g
                          onClick={() =>
                            setResAppliances((p) => ({ ...p, laundry: !p.laundry }))
                          }
                          className="cursor-pointer"
                        >
                          <rect
                            x="328"
                            y="282"
                            width="64"
                            height="63"
                            rx="5"
                            fill="#F8FAFC"
                            stroke={resAppliances.laundry ? '#38BDF8' : '#94A3B8'}
                            strokeWidth="2"
                          />
                          <rect x="334" y="288" width="52" height="10" rx="2" fill="#E2E8F0" />
                          <circle cx="378" cy="293" r="2.5" fill={resAppliances.laundry ? '#22C55E' : '#94A3B8'} />
                          <circle
                            cx="360"
                            cy="322"
                            r="16"
                            fill={resAppliances.laundry ? '#0284C7' : '#CBD5E1'}
                            stroke="#64748B"
                            strokeWidth="2.5"
                          />
                          <text x="360" y="325" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="700">
                            {resAppliances.laundry ? 'ATIVA' : 'OFF'}
                          </text>
                        </g>

                        {/* =====================================================
                            INTERNAL POWER CABLES FROM QUADRO DIRECT TO APPLIANCES
                           ===================================================== */}
                        {/* Main ceiling feeder bus inside the house */}
                        <path
                          d="M542 238 L542 212 L104 212"
                          fill="none"
                          stroke="#94A3B8"
                          strokeWidth="3.5"
                          opacity="0.45"
                        />
                        <path
                          d="M542 238 L542 212 L104 212"
                          fill="none"
                          stroke={interiorPowerColor}
                          strokeWidth="3.2"
                          strokeDasharray="8 8"
                          className="animate-energy-flow"
                        />

                        {/* Drop wire -> Ar-Condicionado */}
                        <path d="M104 212 L104 224" fill="none" stroke="#94A3B8" strokeWidth="3" opacity="0.4" />
                        {resAppliances.ac && (
                          <path
                            d="M104 212 L104 224"
                            fill="none"
                            stroke={interiorPowerColor}
                            strokeWidth="3"
                            strokeDasharray="5 5"
                            className="animate-energy-flow"
                          />
                        )}

                        {/* Drop wire -> TV & Lamp */}
                        <path d="M164 212 L164 314 L140 314" fill="none" stroke="#94A3B8" strokeWidth="2.5" opacity="0.35" />
                        {resAppliances.tv && (
                          <path
                            d="M164 212 L164 314 L140 314"
                            fill="none"
                            stroke={interiorPowerColor}
                            strokeWidth="2.8"
                            strokeDasharray="6 6"
                            className="animate-energy-flow"
                          />
                        )}

                        {/* Drop wire -> Geladeira */}
                        <path d="M277 212 L277 246" fill="none" stroke="#94A3B8" strokeWidth="2.5" opacity="0.35" />
                        {resAppliances.fridge && (
                          <path
                            d="M277 212 L277 246"
                            fill="none"
                            stroke={interiorPowerColor}
                            strokeWidth="2.8"
                            strokeDasharray="6 6"
                            className="animate-energy-flow"
                          />
                        )}

                        {/* Drop wire -> Máquina de Lavar */}
                        <path d="M360 212 L360 282" fill="none" stroke="#94A3B8" strokeWidth="2.5" opacity="0.35" />
                        {resAppliances.laundry && (
                          <path
                            d="M360 212 L360 282"
                            fill="none"
                            stroke={interiorPowerColor}
                            strokeWidth="2.8"
                            strokeDasharray="6 6"
                            className="animate-energy-flow"
                          />
                        )}
                      </g>
                    ) : (
                      /* ================= COMMERCIAL CUTAWAY ================= */
                      <g>
                        {/* Flat Commercial Roof Parapet */}
                        <rect x="34" y="188" width="552" height="16" rx="2" fill="#0B228F" />

                        {/* Stage 01: Commercial Tilted Solar Panel Banks */}
                        <g
                          onClick={() => setActiveStage('paineis')}
                          className="cursor-pointer"
                        >
                          <polygon
                            points="70,186 102,148 292,148 274,186"
                            fill="url(#panelSurface)"
                            stroke={activeStage === 'paineis' ? '#F5911E' : '#93C5FD'}
                            strokeWidth={activeStage === 'paineis' ? 3.2 : 1.6}
                          />
                          <polygon
                            points="312,186 344,148 534,148 516,186"
                            fill="url(#panelSurface)"
                            stroke={activeStage === 'paineis' ? '#F5911E' : '#93C5FD'}
                            strokeWidth={activeStage === 'paineis' ? 3.2 : 1.6}
                          />
                          <line x1="168" y1="148" x2="152" y2="186" stroke="#60A5FA" strokeWidth="1" opacity="0.6" />
                          <line x1="230" y1="148" x2="214" y2="186" stroke="#60A5FA" strokeWidth="1" opacity="0.6" />
                          <line x1="410" y1="148" x2="394" y2="186" stroke="#60A5FA" strokeWidth="1" opacity="0.6" />
                          <line x1="472" y1="148" x2="456" y2="186" stroke="#60A5FA" strokeWidth="1" opacity="0.6" />
                        </g>

                        {/* Commercial Cutaway Interior */}
                        <rect
                          x="44"
                          y="204"
                          width="532"
                          height="164"
                          fill="url(#interiorWall)"
                          stroke="#475569"
                          strokeWidth="3"
                        />
                        <rect x="412" y="206" width="162" height="160" fill="url(#techRoomWall)" />
                        <line x1="236" y1="204" x2="236" y2="368" stroke="#94A3B8" strokeWidth="2.5" />
                        <line x1="412" y1="204" x2="412" y2="368" stroke="#94A3B8" strokeWidth="2.5" />

                        <text x="140" y="359" textAnchor="middle" fill={effectiveIsNight ? '#94A3B8' : '#475569'} fontSize="10" fontWeight="700">
                          SALÃO · AR CENTRAL E CAIXAS
                        </text>
                        <text x="324" y="359" textAnchor="middle" fill={effectiveIsNight ? '#94A3B8' : '#475569'} fontSize="10" fontWeight="700">
                          CÂMARAS FRIAS / EXPOSITORES
                        </text>
                        <text x="493" y="359" textAnchor="middle" fill={effectiveIsNight ? '#93C5FD' : '#0B228F'} fontSize="10" fontWeight="700">
                          SALA TÉCNICA INTERNA
                        </text>

                        {/* Commercial HVAC */}
                        <g
                          onClick={() =>
                            setComAppliances((p) => ({ ...p, hvac: !p.hvac }))
                          }
                          className="cursor-pointer"
                        >
                          <rect
                            x="64"
                            y="224"
                            width="112"
                            height="26"
                            rx="4"
                            fill="#FFFFFF"
                            stroke={comAppliances.hvac ? '#0EA5E9' : '#94A3B8'}
                            strokeWidth="2"
                          />
                          <text x="120" y="240" textAnchor="middle" fill="#334155" fontSize="8.5" fontWeight="700">
                            AR CENTRAL
                          </text>
                          {comAppliances.hvac && (
                            <g stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="4 4" className="animate-energy-flow">
                              <line x1="88" y1="253" x2="82" y2="270" />
                              <line x1="120" y1="253" x2="120" y2="272" />
                              <line x1="152" y1="253" x2="158" y2="270" />
                            </g>
                          )}
                        </g>

                        {/* Commercial POS & LED Lighting */}
                        <g
                          onClick={() =>
                            setComAppliances((p) => ({ ...p, lighting: !p.lighting }))
                          }
                          className="cursor-pointer"
                        >
                          <rect
                            x="72"
                            y="292"
                            width="128"
                            height="48"
                            rx="4"
                            fill="#0F172A"
                            stroke={comAppliances.lighting ? '#38BDF8' : '#64748B'}
                            strokeWidth="2"
                          />
                          <text x="136" y="320" textAnchor="middle" fill={comAppliances.lighting ? '#E0F2FE' : '#64748B'} fontSize="9" fontWeight="700">
                            {comAppliances.lighting ? 'LED + CAIXAS ATIVOS' : 'CAIXAS OFF'}
                          </text>
                        </g>

                        {/* Cold Storage / Refrigerators */}
                        <g
                          onClick={() =>
                            setComAppliances((p) => ({ ...p, cooling: !p.cooling }))
                          }
                          className="cursor-pointer"
                        >
                          <rect
                            x="258"
                            y="244"
                            width="132"
                            height="100"
                            rx="5"
                            fill="#FFFFFF"
                            stroke={comAppliances.cooling ? '#38BDF8' : '#94A3B8'}
                            strokeWidth="2.2"
                          />
                          <rect x="268" y="256" width="50" height="76" rx="3" fill={comAppliances.cooling ? '#BAE6FD' : '#E2E8F0'} />
                          <rect x="328" y="256" width="52" height="76" rx="3" fill={comAppliances.cooling ? '#BAE6FD' : '#E2E8F0'} />
                          <text x="324" y="298" textAnchor="middle" fill="#0F172A" fontSize="8.5" fontWeight="700">
                            CÂMARAS FRIAS
                          </text>
                        </g>

                        {/* Commercial internal ceiling power feeder */}
                        <path
                          d="M542 238 L542 214 L120 214"
                          fill="none"
                          stroke={interiorPowerColor}
                          strokeWidth="3.2"
                          strokeDasharray="8 8"
                          className="animate-energy-flow"
                        />
                        {comAppliances.hvac && (
                          <path d="M120 214 L120 224" fill="none" stroke={interiorPowerColor} strokeWidth="3" strokeDasharray="5 5" className="animate-energy-flow" />
                        )}
                        {comAppliances.lighting && (
                          <path d="M204 214 L204 314 L200 314" fill="none" stroke={interiorPowerColor} strokeWidth="3" strokeDasharray="6 6" className="animate-energy-flow" />
                        )}
                        {comAppliances.cooling && (
                          <path d="M324 214 L324 244" fill="none" stroke={interiorPowerColor} strokeWidth="3" strokeDasharray="6 6" className="animate-energy-flow" />
                        )}
                      </g>
                    )}

                    {/* ============================================================
                        INTERNAL INVERTER + QUADRO (SHARED POSITION INSIDE BUILDING)
                       ============================================================ */}
                    {/* DC Cable: Roof Solar Panels -> straight down into INTERNAL INVERTER */}
                    <path
                      d="M460 184 L460 236"
                      fill="none"
                      stroke="#334155"
                      strokeWidth="5"
                    />
                    {telemetry.generationKw > 0.1 && (
                      <path
                        d="M460 184 L460 236"
                        fill="none"
                        stroke="#F5911E"
                        strokeWidth="4"
                        strokeDasharray="7 7"
                        className="animate-energy-flow"
                      />
                    )}

                    {/* Stage 02: Inverter INSIDE the house/store */}
                    <g
                      onClick={() => setActiveStage('inversor')}
                      className="cursor-pointer"
                    >
                      <rect
                        x="426"
                        y="236"
                        width="72"
                        height="74"
                        rx="7"
                        fill="#0B228F"
                        stroke={activeStage === 'inversor' ? '#F5911E' : '#60A5FA'}
                        strokeWidth={activeStage === 'inversor' ? 3 : 1.6}
                      />
                      <rect x="435" y="248" width="54" height="20" rx="3" fill="#020617" />
                      <text
                        x="462"
                        y="262"
                        textAnchor="middle"
                        fill={telemetry.generationKw > 0 ? '#4ADE80' : '#94A3B8'}
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="600"
                      >
                        {telemetry.generationKw.toFixed(1)}kW
                      </text>
                      <text x="462" y="284" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                        INVERSOR
                      </text>
                      <text x="462" y="297" textAnchor="middle" fill="#FDE047" fontSize="8" fontWeight="600">
                        iSol Solar
                      </text>
                    </g>

                    {/* Cable: Internal Inverter -> Internal Distribution Panel */}
                    <path d="M498 272 L522 272" fill="none" stroke="#334155" strokeWidth="4.5" />
                    {telemetry.generationKw > 0.1 && (
                      <path
                        d="M498 272 L522 272"
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="3.6"
                        strokeDasharray="6 6"
                        className="animate-energy-flow"
                      />
                    )}

                    {/* Stage 03: Internal Distribution Panel (Quadro Elétrico) */}
                    <g
                      onClick={() => setActiveStage('quadro')}
                      className="cursor-pointer"
                    >
                      <rect
                        x="522"
                        y="238"
                        width="42"
                        height="68"
                        rx="5"
                        fill="#1E293B"
                        stroke={activeStage === 'quadro' ? '#F5911E' : '#94A3B8'}
                        strokeWidth={activeStage === 'quadro' ? 3 : 1.6}
                      />
                      <text x="543" y="266" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="700">
                        QUADRO
                      </text>
                      <text x="543" y="279" textAnchor="middle" fill="#38BDF8" fontSize="7.5" fontWeight="600">
                        {telemetry.consumptionKw.toFixed(1)}kW
                      </text>
                      <text x="543" y="293" textAnchor="middle" fill="#CBD5E1" fontSize="7">
                        CASA
                      </text>
                    </g>

                    {/* ============================================================
                        EXTERNAL ENEL BIDIRECTIONAL METER & UTILITY POLE (STAGE 04)
                       ============================================================ */}
                    {/* Cable from House Quadro -> External Enel Meter */}
                    <path d="M564 278 L620 278" fill="none" stroke="#334155" strokeWidth="5" />
                    {telemetry.isExporting && (
                      <path
                        d="M564 278 L620 278"
                        fill="none"
                        stroke="#4ADE80"
                        strokeWidth="4"
                        strokeDasharray="8 7"
                        className="animate-energy-flow"
                      />
                    )}
                    {telemetry.isImporting && (
                      <path
                        d="M564 278 L620 278"
                        fill="none"
                        stroke="#FBBF24"
                        strokeWidth="4"
                        strokeDasharray="8 7"
                        className="animate-energy-flow-reverse"
                      />
                    )}

                    {/* Cable from Enel Meter -> Enel Grid Pole */}
                    <path
                      d="M698 278 L742 278 L742 186"
                      fill="none"
                      stroke="#334155"
                      strokeWidth="4.5"
                      strokeLinejoin="round"
                    />
                    {telemetry.isExporting && (
                      <path
                        d="M698 278 L742 278 L742 186"
                        fill="none"
                        stroke="#4ADE80"
                        strokeWidth="3.6"
                        strokeDasharray="8 7"
                        strokeLinejoin="round"
                        className="animate-energy-flow"
                      />
                    )}
                    {telemetry.isImporting && (
                      <path
                        d="M698 278 L742 278 L742 186"
                        fill="none"
                        stroke="#FBBF24"
                        strokeWidth="3.6"
                        strokeDasharray="8 7"
                        strokeLinejoin="round"
                        className="animate-energy-flow-reverse"
                      />
                    )}

                    {/* Enel Utility Pole */}
                    <g>
                      <rect x="736" y="156" width="12" height="212" fill="#64748B" />
                      <rect x="706" y="170" width="72" height="7" rx="2" fill="#94A3B8" />
                      <rect x="714" y="188" width="56" height="6" rx="2" fill="#94A3B8" />
                      <line x1="778" y1="173" x2="800" y2="167" stroke="#94A3B8" strokeWidth="1.5" />
                      <line x1="770" y1="191" x2="800" y2="185" stroke="#94A3B8" strokeWidth="1.5" />
                    </g>

                    {/* External Meter Pillar + Bidirectional Enel Meter */}
                    <g
                      onClick={() => setActiveStage('rede')}
                      className="cursor-pointer"
                    >
                      {/* Concrete meter wall post */}
                      <rect x="634" y="308" width="50" height="60" fill="#475569" />
                      <rect
                        x="620"
                        y="242"
                        width="78"
                        height="72"
                        rx="7"
                        fill="#0F172A"
                        stroke={
                          activeStage === 'rede'
                            ? '#F5911E'
                            : telemetry.isExporting
                            ? '#4ADE80'
                            : '#FBBF24'
                        }
                        strokeWidth={activeStage === 'rede' ? 3 : 2}
                      />
                      <text x="659" y="258" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">
                        MEDIDOR ENEL
                      </text>
                      <rect x="629" y="264" width="60" height="22" rx="3" fill="#020617" />
                      <text
                        x="659"
                        y="279"
                        textAnchor="middle"
                        fill={
                          telemetry.isExporting
                            ? '#4ADE80'
                            : telemetry.isImporting
                            ? '#FBBF24'
                            : '#CBD5E1'
                        }
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                      >
                        {telemetry.netGridKw >= 0 ? '+' : ''}
                        {telemetry.netGridKw.toFixed(1)}kW
                      </text>
                      <text
                        x="659"
                        y="302"
                        textAnchor="middle"
                        fill={
                          telemetry.isExporting
                            ? '#4ADE80'
                            : telemetry.isImporting
                            ? '#FBBF24'
                            : '#CBD5E1'
                        }
                        fontSize="8"
                        fontWeight="700"
                      >
                        {telemetry.isExporting
                          ? 'GERA CRÉDITOS'
                          : telemetry.isImporting
                          ? 'USA CRÉDITOS'
                          : 'EQUILÍBRIO'}
                      </text>
                    </g>

                    {/* Live Flow Direction Label above Enel Meter */}
                    <g transform="translate(659, 224)">
                      <rect
                        x="-68"
                        y="-13"
                        width="136"
                        height="22"
                        rx="6"
                        fill="#020617"
                        fillOpacity="0.86"
                        stroke={telemetry.isExporting ? '#4ADE80' : '#FBBF24'}
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="2"
                        textAnchor="middle"
                        fill={telemetry.isExporting ? '#4ADE80' : '#FBBF24'}
                        fontSize="9"
                        fontWeight="700"
                      >
                        {telemetry.isExporting
                          ? 'SOBRA → CRÉDITOS ENEL'
                          : telemetry.isImporting
                          ? '← RETORNO DE CRÉDITOS'
                          : 'CONSUMO = GERAÇÃO'}
                      </text>
                    </g>

                    {/* Interactive Numbered Stage Pins */}
                    {[
                      { id: 'paineis' as StageId, x: 310, y: 112, num: '1' },
                      { id: 'inversor' as StageId, x: 426, y: 236, num: '2' },
                      { id: 'quadro' as StageId, x: 564, y: 238, num: '3' },
                      { id: 'rede' as StageId, x: 698, y: 242, num: '4' },
                    ].map((pin) => {
                      const selected = activeStage === pin.id;
                      return (
                        <g
                          key={pin.id}
                          onClick={() => setActiveStage(pin.id)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={pin.x}
                            cy={pin.y}
                            r={selected ? 13 : 10.5}
                            fill={selected ? '#F5911E' : '#0B228F'}
                            stroke="#FFFFFF"
                            strokeWidth="2"
                          />
                          <text
                            x={pin.x}
                            y={pin.y + 4}
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize="10.5"
                            fontWeight="700"
                          >
                            {pin.num}
                          </text>
                        </g>
                      );
                    })}

                    {/* Ground Legend */}
                    <g transform="translate(26, 412)">
                      <line x1="0" y1="0" x2="22" y2="0" stroke="#F5911E" strokeWidth="3.5" strokeDasharray="5 4" />
                      <text x="30" y="4" fill="#CBD5E1" fontSize="11">
                        Telhado → Inversor (CC)
                      </text>

                      <line x1="185" y1="0" x2="207" y2="0" stroke="#38BDF8" strokeWidth="3.5" strokeDasharray="5 4" />
                      <text x="215" y="4" fill="#CBD5E1" fontSize="11">
                        Direto nos Eletrodomésticos
                      </text>

                      <line x1="395" y1="0" x2="417" y2="0" stroke="#4ADE80" strokeWidth="3.5" strokeDasharray="5 4" />
                      <text x="425" y="4" fill="#CBD5E1" fontSize="11">
                        Sobra → Medidor Enel
                      </text>

                      <line x1="575" y1="0" x2="597" y2="0" stroke="#FBBF24" strokeWidth="3.5" strokeDasharray="5 4" />
                      <text x="605" y="4" fill="#CBD5E1" fontSize="11">
                        Uso de Créditos à Noite
                      </text>
                    </g>
                  </svg>

                  {/* Top-left time readout */}
                  <div className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-slate-950/80 backdrop-blur-sm border border-white/15 rounded-lg px-3 py-1.5 flex items-center gap-2.5 text-xs sm:text-sm">
                    <span className="font-mono font-semibold text-amber-300 tabular-nums">
                      {formatHour(hour)}
                    </span>
                    <span className="text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-100 font-medium">
                      {mode === 'residencial'
                        ? 'Casa com Inversor Interno (5,5 kWp)'
                        : 'Comércio com Inversor Interno (32 kWp)'}
                    </span>
                  </div>
                </div>

                {/* Interactive Appliance Toggle Strip */}
                <div className="bg-slate-900/95 border-t border-white/10 px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-300">
                    Ligue ou desligue aparelhos para ver a energia mudar ao vivo:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {mode === 'residencial' ? (
                      <>
                        {(
                          [
                            { key: 'ac', label: 'Ar 12.000 BTUs (1,05 kW)' },
                            { key: 'fridge', label: 'Geladeira (0,35 kW)' },
                            { key: 'tv', label: 'TV + Luzes (0,25 kW)' },
                            { key: 'laundry', label: 'Máquina / Ferro (1,35 kW)' },
                          ] as const
                        ).map((item) => {
                          const on = resAppliances[item.key];
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() =>
                                setResAppliances((prev) => ({
                                  ...prev,
                                  [item.key]: !prev[item.key],
                                }))
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                                on
                                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                                  : 'bg-white/5 text-slate-400 border-white/10 hover:text-slate-200'
                              }`}
                            >
                              <Power className="w-3 h-3" />
                              {item.label}
                            </button>
                          );
                        })}
                      </>
                    ) : (
                      <>
                        {(
                          [
                            { key: 'cooling', label: 'Câmaras Frias (6,8 kW)' },
                            { key: 'hvac', label: 'Ar Central (5,4 kW)' },
                            { key: 'lighting', label: 'LED + Caixas (2,6 kW)' },
                          ] as const
                        ).map((item) => {
                          const on = comAppliances[item.key];
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() =>
                                setComAppliances((prev) => ({
                                  ...prev,
                                  [item.key]: !prev[item.key],
                                }))
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                                on
                                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                                  : 'bg-white/5 text-slate-400 border-white/10 hover:text-slate-200'
                              }`}
                            >
                              <Power className="w-3 h-3" />
                              {item.label}
                            </button>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>

                {/* Video Player Controls Bar */}
                <div className="bg-slate-900 border-t border-white/10 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      aria-label={isPlaying ? 'Pausar animação' : 'Reproduzir animação'}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#F5911E] hover:bg-[#e38112] text-[#07144D] transition-colors"
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setHour(6.5);
                        setWeather('sunny');
                        setIsPlaying(true);
                      }}
                      aria-label="Reiniciar ciclo do dia"
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Time Scrubber */}
                  <div className="flex-1 flex items-center gap-3">
                    <span className="text-xs font-mono text-slate-400 tabular-nums">06h</span>
                    <input
                      type="range"
                      min={6}
                      max={22}
                      step={0.1}
                      value={hour}
                      aria-label="Horário do dia na simulação solar"
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setHour(val);
                        if (val >= 18.2) setWeather('night');
                        else if (weather === 'night') setWeather('sunny');
                      }}
                      className="w-full accent-[#F5911E] cursor-pointer"
                    />
                    <span className="text-xs font-mono text-slate-400 tabular-nums">22h</span>
                  </div>

                  {/* Weather Presets */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(
                      [
                        { id: 'sunny', label: 'Sol', icon: Sun },
                        { id: 'cloudy', label: 'Nublado', icon: Cloud },
                        { id: 'night', label: 'Noite', icon: Moon },
                      ] as const
                    ).map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleWeatherChange(id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          weather === id
                            ? 'bg-white text-[#07144D]'
                            : 'bg-white/10 text-slate-300 hover:bg-white/15'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Panel: Interactive Stage Guide + Live Flow Distribution */}
          <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl bg-white/[0.06] border border-white/15 p-5 sm:p-6">
            <div>
              <p className="text-xs font-medium text-amber-300 mb-3">
                Caminho da Energia em Tempo Real
              </p>

              <div className="grid grid-cols-2 gap-2 mb-5">
                {STAGES.map((stage) => (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setActiveStage(stage.id)}
                    className={`px-3 py-2.5 text-left text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap truncate ${
                      activeStage === stage.id
                        ? 'bg-white text-[#07144D] border-white'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {stage.shortTitle}
                  </button>
                ))}
              </div>

              <div className="pb-5 border-b border-white/10">
                <h3 className="text-lg font-bold text-white">
                  {currentStageInfo.title}
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  {currentStageInfo.description(
                    mode,
                    telemetry.isExporting,
                    effectiveIsNight,
                    telemetry.generationKw,
                    telemetry.consumptionKw
                  )}
                </p>
              </div>
            </div>

            {/* Live Energy Distribution Breakdown */}
            <div className="pt-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-400">Painéis → Inversor</p>
                  <p className="mt-0.5 font-mono text-xl font-semibold text-amber-300 tabular-nums">
                    {telemetry.generationKw.toFixed(2)} kW
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Direto nos Aparelhos</p>
                  <p className="mt-0.5 font-mono text-xl font-semibold text-sky-300 tabular-nums">
                    {telemetry.consumptionKw.toFixed(2)} kW
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Medidor Enel Agora</p>
                  <p
                    className={`mt-0.5 font-mono text-base font-semibold tabular-nums ${
                      telemetry.isExporting
                        ? 'text-emerald-300'
                        : telemetry.isImporting
                        ? 'text-amber-300'
                        : 'text-slate-200'
                    }`}
                  >
                    {telemetry.netGridKw >= 0 ? '+' : ''}
                    {telemetry.netGridKw.toFixed(2)} kW
                  </p>
                  <p className="text-xs text-slate-400">
                    {telemetry.isExporting
                      ? 'Sobra virando créditos'
                      : telemetry.isImporting
                      ? 'Usando créditos Enel'
                      : 'Consumo equilibrado'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Saldo de Créditos (Dia)</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-emerald-300 tabular-nums">
                    +{telemetry.creditsBankKwh.toFixed(1)} kWh
                  </p>
                  <p className="text-xs text-slate-400">
                    ~R$ {telemetry.dailySavingsBrl} economizados/dia
                  </p>
                </div>
              </div>

              <a
                href="#orcamento"
                className="flex items-center justify-center w-full py-2.5 px-4 text-sm font-semibold text-[#07144D] bg-white hover:bg-slate-100 rounded-xl transition-colors"
              >
                Calcular para o meu consumo
              </a>
            </div>
          </div>
        </div>
        )}
        </div>

        {/* Residential Practical Reference Guide — Casa Padrão Caixa */}
        {mode === 'residencial' && (
          <div className="mt-6 rounded-2xl bg-white/[0.06] border border-white/15 p-5 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-2">
                <p className="text-xs font-medium text-amber-300">
                  Sugestão Prática · Residência Padrão Caixa
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-white">
                  Dimensionamento residencial com ar-condicionado Inverter 12.000 BTUs
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Para uma casa padrão Caixa equipada com os eletrodomésticos do dia a dia
                  (geladeira, máquina de lavar, TV, ventiladores, iluminação, ferro de passar
                  e utensílios domésticos) mais{' '}
                  <strong className="text-white font-semibold">
                    1 ar-condicionado de 12.000 BTUs Inverter
                  </strong>{' '}
                  ligado por até 12 horas por dia, recomendamos um kit gerador com capacidade
                  entre <strong className="font-mono text-amber-300">410 e 460 kWh/mês</strong>.
                  A partir daí, considere somar{' '}
                  <strong className="font-mono text-amber-300">+200 kWh/mês</strong> para cada
                  ar-condicionado adicional de 12.000 BTUs de uso diário.
                </p>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-center justify-between gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-white/15 lg:pl-6">
                <div>
                  <span className="block text-xs text-slate-300 mb-2">
                    Ares-condicionados de 12.000 BTUs (uso diário)
                  </span>
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-950/60 rounded-xl border border-white/10">
                    {[1, 2, 3, 4].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setResAcCount(count)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          resAcCount === count
                            ? 'bg-[#F5911E] text-[#07144D]'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {count} {count === 1 ? 'ar' : 'ares'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:text-right lg:text-left xl:text-right">
                  <p className="text-xs text-slate-400">Kit Solar Sugerido</p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-amber-300 tabular-nums whitespace-nowrap">
                    {(410 + (resAcCount - 1) * 200).toLocaleString('pt-BR')} a{' '}
                    {(460 + (resAcCount - 1) * 200).toLocaleString('pt-BR')} kWh/mês
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Casa padrão + {resAcCount} AC 12.000 BTUs Inverter
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Video Posts Playlist / Shelf */}
        <div className="mt-10 pt-8 border-t border-white/10">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h3 className="text-lg font-bold text-white">
              Vídeos e Cenas Explicativas Publicadas
            </h3>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {videos.length} {videos.length === 1 ? 'vídeo' : 'vídeos'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {videos.map((video) => {
              const isSelected = activeVideo?.id === video.id;
              return (
                <div
                  key={video.id}
                  className={`rounded-xl p-5 border transition-colors flex flex-col justify-between ${
                    isSelected
                      ? 'bg-white/12 border-[#F5911E]'
                      : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-300 mb-2">
                      <span>
                        {video.category} · {video.durationLabel}
                      </span>
                      {isAdmin && video.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomVideo(video.id)}
                          aria-label={`Remover vídeo ${video.title}`}
                          className="text-slate-400 hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <h4 className="text-base font-bold text-white leading-snug">
                      {video.title}
                    </h4>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed line-clamp-3">
                      {video.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                    <span className="text-xs text-slate-400">{video.publishedDate}</span>
                    <button
                      type="button"
                      onClick={() => handleSelectVideo(video)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300 hover:text-amber-200 transition-colors"
                    >
                      <Film className="w-4 h-4" />
                      {isSelected ? 'Em exibição' : 'Assistir agora'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Publish Video Modal */}
      {isAdmin && showPublishModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-video-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white text-slate-900 border border-slate-200 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h3 id="publish-video-title" className="text-xl font-bold text-slate-900">
                Publicar Vídeo Explicativo
              </h3>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                aria-label="Fechar janela"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePublishVideo} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Formato da Publicação
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVidType('youtube')}
                    className={`py-2.5 px-3 rounded-lg text-sm font-semibold border transition-colors ${
                      vidType === 'youtube'
                        ? 'bg-[#0B228F] text-white border-[#0B228F]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Link do YouTube
                  </button>
                  <button
                    type="button"
                    onClick={() => setVidType('interactive')}
                    className={`py-2.5 px-3 rounded-lg text-sm font-semibold border transition-colors ${
                      vidType === 'interactive'
                        ? 'bg-[#0B228F] text-white border-[#0B228F]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Cena Animada Interativa
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="vid-title"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Título do Vídeo
                </label>
                <input
                  id="vid-title"
                  type="text"
                  required
                  value={vidTitle}
                  onChange={(e) => setVidTitle(e.target.value)}
                  placeholder="Ex: Como o inversor gera economia no supermercado"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="vid-cat"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Categoria
                  </label>
                  <select
                    id="vid-cat"
                    value={vidCategory}
                    onChange={(e) =>
                      setVidCategory(
                        e.target.value as 'Residencial' | 'Comercial' | 'Educativo'
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0B228F]"
                  >
                    <option value="Residencial">Residencial</option>
                    <option value="Comercial">Comercial</option>
                    <option value="Educativo">Educativo</option>
                  </select>
                </div>

                {vidType === 'interactive' && (
                  <div>
                    <label
                      htmlFor="vid-scene"
                      className="block text-sm font-semibold text-slate-700 mb-1.5"
                    >
                      Cenário da Animação
                    </label>
                    <select
                      id="vid-scene"
                      value={vidScenarioMode}
                      onChange={(e) =>
                        setVidScenarioMode(e.target.value as BuildingMode)
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0B228F]"
                    >
                      <option value="residencial">Residência</option>
                      <option value="comercial">Comércio</option>
                      <option value="fatura">Conta Enel Ceará</option>
                    </select>
                  </div>
                )}
              </div>

              {vidType === 'youtube' && (
                <div>
                  <label
                    htmlFor="vid-url"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    URL do Vídeo (YouTube)
                  </label>
                  <input
                    id="vid-url"
                    type="url"
                    required
                    value={vidUrl}
                    onChange={(e) => setVidUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="vid-desc"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Explicação / Resumo
                </label>
                <textarea
                  id="vid-desc"
                  rows={3}
                  required
                  value={vidDescription}
                  onChange={(e) => setVidDescription(e.target.value)}
                  placeholder="Explique o que o cliente vai aprender neste vídeo..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                />
              </div>

              {vidError && (
                <p className="text-sm font-medium text-rose-600">{vidError}</p>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={vidSubmitting}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] disabled:opacity-60 rounded-lg"
                >
                  {vidSubmitting ? 'Publicando...' : 'Publicar Vídeo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
