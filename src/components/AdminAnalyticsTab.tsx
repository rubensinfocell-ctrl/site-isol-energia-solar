import { useMemo, useState } from 'react';
import {
  Download,
  Globe2,
  MapPin,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
} from 'lucide-react';
import {
  getFortalezaDateKeys,
  getLastNDaysKeys,
  SiteVisitRecord,
  VisitDevice,
} from '../utils/siteAnalytics';

type AnalyticsPeriod = 'hoje' | '7d' | '30d' | 'todos';

interface AdminAnalyticsTabProps {
  visits: SiteVisitRecord[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
}

const DEVICE_LABELS: Record<VisitDevice, string> = {
  mobile: 'Celular',
  desktop: 'Computador',
  tablet: 'Tablet',
};

function formatDayShort(dateKey: string): string {
  const [, m, d] = dateKey.split('-');
  return `${d}/${m}`;
}

function formatVisitTimestamp(ms: number): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Fortaleza',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function AdminAnalyticsTab({
  visits,
  loading,
  error,
  onRefresh,
}: AdminAnalyticsTabProps) {
  const [period, setPeriod] = useState<AnalyticsPeriod>('30d');
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [showAllRegions, setShowAllRegions] = useState(false);

  const now = useMemo(() => new Date(), [visits]);
  const { dateKey: todayKey, monthKey: currentMonthKey } = useMemo(
    () => getFortalezaDateKeys(now),
    [now]
  );
  const yesterdayKey = useMemo(
    () => getFortalezaDateKeys(new Date(now.getTime() - 86400000)).dateKey,
    [now]
  );

  const last7Keys = useMemo(() => new Set(getLastNDaysKeys(7, now)), [now]);
  const last14Keys = useMemo(() => getLastNDaysKeys(14, now), [now]);
  const last30Keys = useMemo(() => new Set(getLastNDaysKeys(30, now)), [now]);

  // Core KPI counts
  const kpis = useMemo(() => {
    let today = 0;
    let yesterday = 0;
    let week = 0;
    let monthCurrent = 0;
    let last30 = 0;

    for (const v of visits) {
      if (v.dateKey === todayKey) today += 1;
      if (v.dateKey === yesterdayKey) yesterday += 1;
      if (last7Keys.has(v.dateKey)) week += 1;
      if (v.monthKey === currentMonthKey) monthCurrent += 1;
      if (last30Keys.has(v.dateKey)) last30 += 1;
    }

    return {
      today,
      yesterday,
      week,
      monthCurrent,
      last30,
      total: visits.length,
    };
  }, [visits, todayKey, yesterdayKey, last7Keys, currentMonthKey, last30Keys]);

  // Filtered visits for regional, device, and source breakdowns
  const filteredVisits = useMemo(() => {
    if (period === 'hoje') return visits.filter((v) => v.dateKey === todayKey);
    if (period === '7d') return visits.filter((v) => last7Keys.has(v.dateKey));
    if (period === '30d') return visits.filter((v) => last30Keys.has(v.dateKey));
    return visits;
  }, [visits, period, todayKey, last7Keys, last30Keys]);

  // 14-day daily bar chart data
  const dailySeries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const key of last14Keys) counts.set(key, 0);
    for (const v of visits) {
      if (counts.has(v.dateKey)) {
        counts.set(v.dateKey, (counts.get(v.dateKey) ?? 0) + 1);
      }
    }
    const items = last14Keys.map((key) => ({
      dateKey: key,
      label: formatDayShort(key),
      count: counts.get(key) ?? 0,
      isToday: key === todayKey,
    }));
    const maxCount = Math.max(1, ...items.map((i) => i.count));
    return { items, maxCount };
  }, [visits, last14Keys, todayKey]);

  const activeDayItem = useMemo(() => {
    if (selectedDayKey) {
      return dailySeries.items.find((d) => d.dateKey === selectedDayKey) ?? null;
    }
    return dailySeries.items[dailySeries.items.length - 1] ?? null;
  }, [dailySeries.items, selectedDayKey]);

  // Region breakdown
  const regions = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of filteredVisits) {
      const key = v.regionLabel || 'Região não identificada';
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([label, count]) => ({
        label,
        count,
        pct: filteredVisits.length > 0 ? Math.round((count / filteredVisits.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredVisits]);

  // Referrer source breakdown
  const referrers = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of filteredVisits) {
      map.set(v.referrer, (map.get(v.referrer) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([label, count]) => ({
        label,
        count,
        pct: filteredVisits.length > 0 ? Math.round((count / filteredVisits.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredVisits]);

  // Device breakdown
  const devices = useMemo(() => {
    const counts: Record<VisitDevice, number> = {
      mobile: 0,
      desktop: 0,
      tablet: 0,
    };
    for (const v of filteredVisits) {
      if (v.device in counts) counts[v.device] += 1;
    }
    return (['mobile', 'desktop', 'tablet'] as VisitDevice[]).map((dev) => ({
      id: dev,
      label: DEVICE_LABELS[dev],
      count: counts[dev],
      pct:
        filteredVisits.length > 0
          ? Math.round((counts[dev] / filteredVisits.length) * 100)
          : 0,
    }));
  }, [filteredVisits]);

  const visibleRegions = showAllRegions ? regions : regions.slice(0, 7);

  function handleExportCsv() {
    if (filteredVisits.length === 0) return;
    const header = 'Data,Horario,Regiao,Cidade,Estado,Pais,Dispositivo,Origem\n';
    const rows = filteredVisits
      .map((v) => {
        const safe = (val: string) => `"${val.replace(/"/g, '""')}"`;
        return [
          v.dateKey,
          formatVisitTimestamp(v.createdAtMs),
          safe(v.regionLabel),
          safe(v.city),
          safe(v.region),
          safe(v.country),
          DEVICE_LABELS[v.device],
          v.referrer,
        ].join(',');
      })
      .join('\n');

    const blob = new Blob(['\uFEFF' + header + rows], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `acessos-isol-${todayKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Monitoramento de Acessos do Site
          </h3>
          <p className="text-xs text-slate-500">
            Contagem por sessão única · Fuso horário Ceará (Fortaleza)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredVisits.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Atualizando...' : 'Atualizar'}
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3"
        >
          {error}
        </p>
      )}

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-medium text-slate-500">Diário (Hoje)</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#0B228F] tabular-nums">
            {kpis.today.toLocaleString('pt-BR')}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            Ontem: {kpis.yesterday.toLocaleString('pt-BR')}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-medium text-slate-500">Semanal (7d)</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {kpis.week.toLocaleString('pt-BR')}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            Média {Math.round(kpis.week / 7)}/dia
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-medium text-slate-500">Mensal (Mês)</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {kpis.monthCurrent.toLocaleString('pt-BR')}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            30 dias: {kpis.last30.toLocaleString('pt-BR')}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-medium text-slate-500">Regiões</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#D97706] tabular-nums">
            {regions.length.toLocaleString('pt-BR')}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            Total: {kpis.total.toLocaleString('pt-BR')} acessos
          </p>
        </div>
      </div>

      {/* 14-Day Daily Bar Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h4 className="text-xs font-bold text-slate-900">
              Acessos Diários (Últimos 14 dias)
            </h4>
            <p className="text-[11px] text-slate-500">
              Toque em uma barra para ver o total daquele dia
            </p>
          </div>
          {activeDayItem && (
            <div className="text-right">
              <p className="text-[11px] text-slate-500">
                {activeDayItem.isToday ? 'Hoje' : activeDayItem.label}
              </p>
              <p className="font-mono text-sm font-bold text-[#0B228F] tabular-nums">
                {activeDayItem.count}{' '}
                {activeDayItem.count === 1 ? 'acesso' : 'acessos'}
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-14 gap-1.5 items-end h-28 pt-2">
          {dailySeries.items.map((item) => {
            const heightPct =
              item.count === 0
                ? 4
                : Math.max(12, Math.round((item.count / dailySeries.maxCount) * 100));
            const isSelected = activeDayItem?.dateKey === item.dateKey;
            return (
              <button
                key={item.dateKey}
                type="button"
                onClick={() => setSelectedDayKey(item.dateKey)}
                title={`${item.label}: ${item.count} acesso(s)`}
                className="flex flex-col items-center justify-end h-full gap-1.5 group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0B228F] rounded-xs"
              >
                <div className="w-full flex-1 flex items-end">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-t-sm transition-colors ${
                      item.isToday
                        ? 'bg-[#F5911E]'
                        : isSelected
                        ? 'bg-[#0B228F]'
                        : 'bg-[#0B228F]/30 group-hover:bg-[#0B228F]/65'
                    }`}
                  />
                </div>
                <span className="font-mono text-[9px] text-slate-500 tabular-nums leading-none">
                  {item.label.slice(0, 2)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Period Filter for Regional, Traffic Source & Device Breakdowns */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p className="text-xs font-semibold text-slate-700">
          Detalhamento por Região e Origem ({filteredVisits.length}{' '}
          {filteredVisits.length === 1 ? 'acesso' : 'acessos'})
        </p>
        <div
          role="group"
          aria-label="Filtrar período do monitoramento"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          {(
            [
              { id: 'hoje', label: 'Hoje' },
              { id: '7d', label: '7 dias' },
              { id: '30d', label: '30 dias' },
              { id: 'todos', label: 'Todos' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPeriod(item.id)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                period === item.id
                  ? 'bg-white text-[#0B228F] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Regions Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#F5911E]" aria-hidden="true" />
            <h4 className="text-xs font-bold text-slate-900">
              Regiões que Estão Acessando (Cidade / Estado)
            </h4>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {regions.length} {regions.length === 1 ? 'local' : 'locais'}
          </span>
        </div>

        {regions.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">
            Ainda não há acessos registrados neste período. Assim que novos clientes
            abrirem o site, as cidades e estados aparecerão automaticamente aqui.
          </p>
        ) : (
          <div className="space-y-2.5">
            {visibleRegions.map((reg) => (
              <div key={reg.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800 truncate">
                    {reg.label}
                  </span>
                  <span className="font-mono text-slate-600 tabular-nums shrink-0">
                    {reg.count} ({reg.pct}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${Math.max(4, reg.pct)}%` }}
                    className="h-full bg-[#0B228F] rounded-full"
                  />
                </div>
              </div>
            ))}

            {regions.length > 7 && (
              <button
                type="button"
                onClick={() => setShowAllRegions((prev) => !prev)}
                className="text-xs font-semibold text-[#0B228F] hover:underline pt-1 cursor-pointer"
              >
                {showAllRegions
                  ? 'Mostrar menos regiões'
                  : `Ver todas as ${regions.length} regiões`}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Sources & Devices Side-by-Side */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Traffic Sources */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-[#0B228F]" aria-hidden="true" />
            <h4 className="text-xs font-bold text-slate-900">
              Origem dos Acessos
            </h4>
          </div>
          {referrers.length === 0 ? (
            <p className="text-xs text-slate-500">Sem dados no período.</p>
          ) : (
            <div className="space-y-2">
              {referrers.map((ref) => (
                <div
                  key={ref.label}
                  className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0"
                >
                  <span className="font-medium text-slate-700">{ref.label}</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {ref.count} · {ref.pct}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Devices */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h4 className="text-xs font-bold text-slate-900">
            Dispositivos Utilizados
          </h4>
          <div className="space-y-2.5">
            {devices.map((dev) => {
              const Icon =
                dev.id === 'mobile'
                  ? Smartphone
                  : dev.id === 'tablet'
                  ? Tablet
                  : Monitor;
              return (
                <div key={dev.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <Icon className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      {dev.label}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {dev.count} ({dev.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${dev.count > 0 ? Math.max(4, dev.pct) : 0}%` }}
                      className="h-full bg-[#F5911E] rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Visits Feed */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <h4 className="text-xs font-bold text-slate-900">
          Últimos Acessos Registrados
        </h4>
        {filteredVisits.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhum acesso registrado ainda para o filtro selecionado.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredVisits.slice(0, 10).map((visit) => (
              <div
                key={visit.id}
                className="py-2 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">
                    {visit.regionLabel}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {DEVICE_LABELS[visit.device]} · Origem: {visit.referrer}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                  {formatVisitTimestamp(visit.createdAtMs)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
