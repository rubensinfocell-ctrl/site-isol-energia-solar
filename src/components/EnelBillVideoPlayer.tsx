import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, CheckCircle2, ArrowRight } from 'lucide-react';

export type BillChapterId =
  | 'resumo'
  | 'medidor'
  | 'compensacao'
  | 'taxas'
  | 'creditos';

type ConnectionPhase = 'monofasico' | 'bifasico' | 'trifasico';

interface BillChapter {
  id: BillChapterId;
  step: string;
  shortTitle: string;
  title: string;
  durationSec: number;
  caption: string;
  checkTip: string;
}

const CHAPTERS: BillChapter[] = [
  {
    id: 'resumo',
    step: '01',
    shortTitle: '01. Resumo e Padrão',
    title: '01. Dados da Unidade, Padrão e Valor Final',
    durationSec: 9,
    caption:
      'No topo da fatura Enel Ceará, confira seu Nº do Cliente, o tipo de ligação (monofásico, bifásico ou trifásico) e a queda no valor total a pagar.',
    checkTip:
      'Lembre-se: a energia que você consome direto das placas durante o dia nem entra na cobrança da Enel — já é economia imediata.',
  },
  {
    id: 'medidor',
    step: '02',
    shortTitle: '02. Leitura 03 e 103',
    title: '02. Leitura do Medidor Bidirecional (03 e 103)',
    durationSec: 11,
    caption:
      'O código 03 mostra o que você puxou da rede (ex: à noite). O código 103 mostra a energia excedente que seu telhado injetou na rede da Enel.',
    checkTip:
      'Como conferir: faça Leitura Atual menos Leitura Anterior no código 103. Esse número representa a sobra enviada à rede no mês.',
  },
  {
    id: 'compensacao',
    step: '03',
    shortTitle: '03. Energia Compensada',
    title: '03. Desconto da Energia Injetada (SCEE)',
    durationSec: 10,
    caption:
      'Na tabela de itens, a Enel cobra o consumo vindo da rede e logo abaixo aplica o desconto negativo da Energia Injetada/Compensada.',
    checkTip:
      'Verifique se a linha "Energia Ativa Injetada / Compensada" aparece com valor negativo (-) abatendo o seu consumo faturado.',
  },
  {
    id: 'taxas',
    step: '04',
    shortTitle: '04. Fio B e Iluminação',
    title: '04. Taxa Mínima, Fio B (Lei 14.300) e CIP',
    durationSec: 10,
    caption:
      'Mesmo gerando 100% do que consome, a fatura mantém a Iluminação Pública (CIP da prefeitura) e o custo de disponibilidade ou parcela do Fio B.',
    checkTip:
      'Custo de disponibilidade mínimo: Monofásico = 30 kWh · Bifásico = 50 kWh · Trifásico = 100 kWh. A CIP varia conforme o município.',
  },
  {
    id: 'creditos',
    step: '05',
    shortTitle: '05. Saldo de Créditos',
    title: '05. Demonstrativo de Créditos Acumulados (60 meses)',
    durationSec: 10,
    caption:
      'No rodapé da conta, confira seu Saldo Atual em kWh. Tudo o que sobra no mês fica guardado por até 60 meses para meses mais nublados ou mais uso de ar.',
    checkTip:
      'Confira sempre a linha "Saldo a Expirar em 30 dias" e acompanhe seu saldo crescer nos meses de sol forte em Iguatu.',
  },
];

const PHASE_CONFIG: Record<
  ConnectionPhase,
  { label: string; minKwh: number; feeBrl: number; totalBrl: number }
> = {
  monofasico: {
    label: 'Monofásico (30 kWh)',
    minKwh: 30,
    feeBrl: 29.4,
    totalBrl: 74.8,
  },
  bifasico: {
    label: 'Bifásico (50 kWh)',
    minKwh: 50,
    feeBrl: 44.2,
    totalBrl: 89.6,
  },
  trifasico: {
    label: 'Trifásico (100 kWh)',
    minKwh: 100,
    feeBrl: 88.5,
    totalBrl: 133.9,
  },
};

const TOTAL_VIDEO_SECONDS = CHAPTERS.reduce((acc, c) => acc + c.durationSec, 0);

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function EnelBillVideoPlayer() {
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [phase, setPhase] = useState<ConnectionPhase>('bifasico');

  // Determine active chapter from elapsed video time
  let cumulative = 0;
  let activeChapterIndex = 0;
  for (let i = 0; i < CHAPTERS.length; i++) {
    const end = cumulative + CHAPTERS[i].durationSec;
    if (elapsedSec < end || i === CHAPTERS.length - 1) {
      activeChapterIndex = i;
      break;
    }
    cumulative = end;
  }
  const activeChapter = CHAPTERS[activeChapterIndex];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 0.2;
        if (next >= TOTAL_VIDEO_SECONDS) return 0;
        return Number(next.toFixed(1));
      });
    }, 200);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  function jumpToChapter(id: BillChapterId) {
    let startAt = 0;
    for (const ch of CHAPTERS) {
      if (ch.id === id) break;
      startAt += ch.durationSec;
    }
    setElapsedSec(startAt + 0.1);
  }

  const phaseInfo = PHASE_CONFIG[phase];

  const isHighlighted = (id: BillChapterId) => activeChapter.id === id;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left 8 cols: Animated Video Player showing Realistic Enel Ceará Solar Bill */}
      <div className="lg:col-span-8 flex flex-col rounded-2xl overflow-hidden bg-slate-950 border border-white/15">
        {/* Video Top Bar inside player */}
        <div className="bg-slate-900/95 border-b border-white/10 px-4 py-2.5 sm:px-5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-amber-300 tabular-nums">
              {activeChapter.step}/05
            </span>
            <span className="text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-100 font-semibold">
              Guia Animado: Conta de Energia Enel Ceará (Com Energia Solar)
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {(['monofasico', 'bifasico', 'trifasico'] as ConnectionPhase[]).map(
              (p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPhase(p)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    phase === p
                      ? 'bg-[#F5911E] text-[#07144D]'
                      : 'bg-white/10 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {p === 'monofasico'
                    ? 'Monofásico'
                    : p === 'bifasico'
                    ? 'Bifásico'
                    : 'Trifásico'}
                </button>
              )
            )}
          </div>
        </div>

        {/* Visual Animated Bill Canvas */}
        <div className="relative p-4 sm:p-6 bg-gradient-to-br from-slate-900 via-[#0A1744] to-slate-950 flex-1">
          {/* Interactive Enel Ceará Bill Document */}
          <div className="bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-300 overflow-hidden max-w-2xl mx-auto">
            {/* SECTION 01: HEADER & TOTAL */}
            <div
              onClick={() => jumpToChapter('resumo')}
              className={`cursor-pointer p-4 border-b border-slate-200 transition-all duration-300 ${
                isHighlighted('resumo')
                  ? 'ring-2 ring-inset ring-[#F5911E] bg-amber-50/70'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display font-extrabold text-base tracking-tight text-[#0B228F]">
                      enel
                    </span>
                    <span className="text-xs font-semibold text-slate-600">
                      Enel Distribuição Ceará · Conta Mensal de Energia
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                    Nº Cliente: 4082915-7 · Iguatu - CE · Padrão: {phaseInfo.label}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[10px] font-semibold text-slate-500">
                    TOTAL A PAGAR (COM SOLAR)
                  </p>
                  <p className="font-mono text-2xl font-extrabold text-[#0B228F] tabular-nums leading-tight">
                    R$ {phaseInfo.totalBrl.toFixed(2).replace('.', ',')}
                  </p>
                  <p className="text-[11px] font-medium text-emerald-700">
                    Antes sem solar: ~R$ 648,00
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 02: MEDIDOR BIDIRECIONAL (03 vs 103) */}
            <div
              onClick={() => jumpToChapter('medidor')}
              className={`cursor-pointer p-4 border-b border-slate-200 transition-all duration-300 ${
                isHighlighted('medidor')
                  ? 'ring-2 ring-inset ring-[#F5911E] bg-amber-50/70'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold text-slate-800">
                  Leitura do Medidor Bidirecional (Como Conferir os kWh)
                </p>
                <span className="font-mono text-[11px] font-semibold text-[#0B228F]">
                  Códigos 03 e 103
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">
                      Cód. 03 · Energia Consumida
                    </span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      240 kWh
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                    Atual 14.520 − Anterior 14.280 = 240 kWh
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Energia vinda da rede (noite / nuvens)
                  </p>
                </div>

                <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-emerald-950">
                      Cód. 103 · Energia Injetada
                    </span>
                    <span className="font-mono font-bold text-emerald-700 tabular-nums">
                      390 kWh
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-emerald-800 tabular-nums">
                    Atual 08.910 − Anterior 08.520 = 390 kWh
                  </p>
                  <p className="mt-0.5 text-[11px] text-emerald-800">
                    Excedente enviado das placas para a Enel
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 03 & 04: ITENS DE FATURAMENTO */}
            <div className="grid grid-cols-1 sm:grid-cols-12 border-b border-slate-200">
              {/* Compensação (Stage 03) */}
              <div
                onClick={() => jumpToChapter('compensacao')}
                className={`sm:col-span-7 cursor-pointer p-4 border-b sm:border-b-0 sm:border-r border-slate-200 transition-all duration-300 ${
                  isHighlighted('compensacao')
                    ? 'ring-2 ring-inset ring-[#F5911E] bg-amber-50/70'
                    : 'opacity-65 hover:opacity-100'
                }`}
              >
                <p className="text-xs font-bold text-slate-800 mb-2">
                  Faturamento de Energia e Desconto Solar (SCEE)
                </p>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2 text-slate-700">
                    <span>Energia Consumida (240 kWh)</span>
                    <span className="font-mono tabular-nums">R$ 235,20</span>
                  </div>
                  <div className="flex justify-between gap-2 font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
                    <span>Energia Injetada / Compensada (-240 kWh)</span>
                    <span className="font-mono tabular-nums">- R$ 214,60</span>
                  </div>
                  <p className="text-[11px] text-slate-500 pt-0.5">
                    O crédito solar abate o consumo puxado da rede direto na fatura.
                  </p>
                </div>
              </div>

              {/* Taxas obrigatórias (Stage 04) */}
              <div
                onClick={() => jumpToChapter('taxas')}
                className={`sm:col-span-5 cursor-pointer p-4 transition-all duration-300 ${
                  isHighlighted('taxas')
                    ? 'ring-2 ring-inset ring-[#F5911E] bg-amber-50/70'
                    : 'opacity-65 hover:opacity-100'
                }`}
              >
                <p className="text-xs font-bold text-slate-800 mb-2">
                  Encargos Mínimos e CIP
                </p>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2 text-slate-700">
                    <span>Disponib. / Fio B</span>
                    <span className="font-mono tabular-nums">
                      R$ {phaseInfo.feeBrl.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-slate-700">
                    <span>Iluminação Pública (CIP)</span>
                    <span className="font-mono tabular-nums">R$ 24,80</span>
                  </div>
                  <div className="flex justify-between gap-2 text-slate-700">
                    <span>Diferença TUSD Fio B</span>
                    <span className="font-mono tabular-nums">R$ 20,60</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 05: SALDO DE CRÉDITOS SCEE */}
            <div
              onClick={() => jumpToChapter('creditos')}
              className={`cursor-pointer p-4 transition-all duration-300 ${
                isHighlighted('creditos')
                  ? 'ring-2 ring-inset ring-[#F5911E] bg-amber-50/70'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold text-slate-800">
                  Demonstrativo de Créditos de Energia (Validade: 60 meses)
                </p>
                <span className="text-[11px] font-semibold text-emerald-700">
                  A expirar em 30 dias: 0 kWh
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                  <p className="text-[10px] text-slate-500">Saldo Anterior</p>
                  <p className="font-mono text-sm font-bold text-slate-800 tabular-nums">
                    310 kWh
                  </p>
                </div>
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2">
                  <p className="text-[10px] text-emerald-800">Sobra deste Mês</p>
                  <p className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                    +150 kWh
                  </p>
                </div>
                <div className="rounded-lg bg-[#0B228F] text-white p-2">
                  <p className="text-[10px] text-blue-200">Saldo Atual Total</p>
                  <p className="font-mono text-sm font-bold tabular-nums">
                    460 kWh
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Synchronized Subtitle / Caption Track inside video */}
          <div className="mt-4 max-w-2xl mx-auto rounded-xl bg-slate-950/85 border border-white/15 px-4 py-3 text-center">
            <p className="text-xs sm:text-sm text-white font-medium leading-relaxed">
              {activeChapter.caption}
            </p>
          </div>
        </div>

        {/* Video Controls & Timeline Bar */}
        <div className="bg-slate-900 border-t border-white/10 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pausar explicação da fatura' : 'Reproduzir explicação da fatura'}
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
                setElapsedSec(0);
                setIsPlaying(true);
              }}
              aria-label="Reiniciar vídeo explicativo da conta Enel"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 flex items-center gap-3">
            <span className="text-xs font-mono text-amber-300 tabular-nums">
              {formatTimer(elapsedSec)}
            </span>
            <input
              type="range"
              min={0}
              max={TOTAL_VIDEO_SECONDS}
              step={0.5}
              value={elapsedSec}
              aria-label="Linha do tempo do vídeo explicativo da conta Enel Ceará"
              onChange={(e) => setElapsedSec(Number(e.target.value))}
              className="w-full accent-[#F5911E] cursor-pointer"
            />
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {formatTimer(TOTAL_VIDEO_SECONDS)}
            </span>
          </div>
        </div>
      </div>

      {/* Right 4 cols: Interactive Chapter Index & Client Verification Checklist */}
      <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl bg-white/[0.06] border border-white/15 p-5 sm:p-6">
        <div>
          <p className="text-xs font-medium text-amber-300 mb-3">
            Capítulos · O que Conferir na Conta Enel CE
          </p>

          <div className="space-y-1.5 mb-5">
            {CHAPTERS.map((ch) => {
              const active = ch.id === activeChapter.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => jumpToChapter(ch.id)}
                  className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm font-semibold rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-white text-[#07144D] border-white'
                      : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <span className="truncate">{ch.shortTitle}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums shrink-0 ${
                      active ? 'text-[#0B228F]' : 'text-slate-400'
                    }`}
                  >
                    {ch.durationSec}s
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pb-5 border-b border-white/10 space-y-2.5">
            <h3 className="text-base sm:text-lg font-bold text-white">
              {activeChapter.title}
            </h3>
            <div className="flex items-start gap-2.5 text-sm text-slate-300 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
              <p>{activeChapter.checkTip}</p>
            </div>
          </div>
        </div>

        <div className="pt-5 space-y-3">
          <p className="text-xs text-slate-300 leading-relaxed">
            Dúvida na leitura da sua conta da Enel? Traga sua fatura na nossa loja
            no Magno Center ou envie uma foto pelo WhatsApp da iSol para conferirmos
            junto com você.
          </p>
          <a
            href="#orcamento"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 text-sm font-semibold text-[#07144D] bg-white hover:bg-slate-100 rounded-xl transition-colors"
          >
            Analisar minha conta com a iSol
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
