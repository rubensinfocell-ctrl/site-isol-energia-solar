export type VisitDevice = 'mobile' | 'desktop' | 'tablet';
export type VisitReferrer =
  | 'Direto'
  | 'Google'
  | 'Instagram'
  | 'Facebook'
  | 'WhatsApp'
  | 'Outro';

export interface SiteVisitRecord {
  id: string;
  dateKey: string;
  monthKey: string;
  city: string;
  region: string;
  country: string;
  regionLabel: string;
  device: VisitDevice;
  referrer: VisitReferrer;
  path: string;
  createdAtMs: number;
}

export interface VisitGeoInfo {
  city: string;
  region: string;
  country: string;
  regionLabel: string;
}

const BRAZIL_STATE_CODES: Record<string, string> = {
  acre: 'AC',
  alagoas: 'AL',
  amapa: 'AP',
  amazonas: 'AM',
  bahia: 'BA',
  ceara: 'CE',
  'distrito federal': 'DF',
  'espirito santo': 'ES',
  goias: 'GO',
  maranhao: 'MA',
  'mato grosso': 'MT',
  'mato grosso do sul': 'MS',
  'minas gerais': 'MG',
  para: 'PA',
  paraiba: 'PB',
  parana: 'PR',
  pernambuco: 'PE',
  piaui: 'PI',
  'rio de janeiro': 'RJ',
  'rio grande do norte': 'RN',
  'rio grande do sul': 'RS',
  rondonia: 'RO',
  roraima: 'RR',
  'santa catarina': 'SC',
  'sao paulo': 'SP',
  sergipe: 'SE',
  tocantins: 'TO',
};

function normalizeStateAbbr(region: string, regionCode?: string): string {
  if (regionCode && regionCode.trim().length === 2) {
    return regionCode.trim().toUpperCase();
  }
  const normalized = region
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  return BRAZIL_STATE_CODES[normalized] || region.trim().slice(0, 24);
}

export function getFortalezaDateKeys(date: Date = new Date()): {
  dateKey: string;
  monthKey: string;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Fortaleza',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const month = parts.find((p) => p.type === 'month')?.value ?? '01';
    const day = parts.find((p) => p.type === 'day')?.value ?? '01';
    return {
      dateKey: `${year}-${month}-${day}`,
      monthKey: `${year}-${month}`,
    };
  } catch {
    const iso = date.toISOString();
    return {
      dateKey: iso.slice(0, 10),
      monthKey: iso.slice(0, 7),
    };
  }
}

export function getLastNDaysKeys(days: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    keys.push(getFortalezaDateKeys(d).dateKey);
  }
  return keys;
}

export function detectDeviceCategory(): VisitDevice {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent.toLowerCase();
  if (/ipad|tablet|(android(?!.*mobile))/.test(ua)) {
    return 'tablet';
  }
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

export function detectReferrerSource(): VisitReferrer {
  if (typeof window === 'undefined') return 'Direto';
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = (params.get('utm_source') || '').toLowerCase();
    const gclid = params.get('gclid');
    const fbclid = params.get('fbclid');
    const ref = (document.referrer || '').toLowerCase();
    const combined = `${utm} ${ref}`;

    if (gclid || combined.includes('google') || combined.includes('gads')) {
      return 'Google';
    }
    if (combined.includes('instagram') || combined.includes('l.instagram')) {
      return 'Instagram';
    }
    if (combined.includes('whatsapp') || combined.includes('wa.me')) {
      return 'WhatsApp';
    }
    if (fbclid || combined.includes('facebook') || combined.includes('fb.com')) {
      return 'Facebook';
    }
    if (!ref || ref.includes(window.location.hostname.toLowerCase())) {
      return 'Direto';
    }
    return 'Outro';
  } catch {
    return 'Direto';
  }
}

function fallbackGeoFromTimezone(): VisitGeoInfo {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'America/Fortaleza' || tz === 'America/Recife' || tz === 'America/Maceio') {
      return {
        city: 'Nordeste',
        region: 'CE / Nordeste',
        country: 'BR',
        regionLabel: 'Ceará / Nordeste (Fuso Fortaleza)',
      };
    }
    if (tz.startsWith('America/Sao_Paulo') || tz.startsWith('America/Bahia')) {
      return {
        city: 'Brasil',
        region: 'Brasil',
        country: 'BR',
        regionLabel: 'Brasil (Fuso Brasília)',
      };
    }
    if (tz) {
      const cleanTz = tz.split('/').pop()?.replace(/_/g, ' ') || 'Região externa';
      return {
        city: cleanTz.slice(0, 80),
        region: tz.slice(0, 80),
        country: 'BR',
        regionLabel: `${cleanTz} (Fuso)`.slice(0, 120),
      };
    }
  } catch {
    // ignore timezone errors
  }
  return {
    city: 'Não identificada',
    region: 'Brasil',
    country: 'BR',
    regionLabel: 'Região não identificada',
  };
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 3500): Promise<Record<string, unknown> | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    return data;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function detectVisitorRegion(): Promise<VisitGeoInfo> {
  // Primary: ipwho.is (HTTPS, CORS-friendly, no API key required)
  const primary = await fetchJsonWithTimeout(
    'https://ipwho.is/?fields=success,city,region,region_code,country_code'
  );
  if (primary && primary.success !== false && typeof primary.city === 'string' && primary.city.trim()) {
    const city = primary.city.trim().slice(0, 80);
    const rawRegion = typeof primary.region === 'string' && primary.region.trim() ? primary.region.trim() : 'Brasil';
    const regionCode = typeof primary.region_code === 'string' ? primary.region_code : undefined;
    const country =
      typeof primary.country_code === 'string' && primary.country_code.trim().length >= 2
        ? primary.country_code.trim().toUpperCase().slice(0, 60)
        : 'BR';
    const stateShort = country === 'BR' ? normalizeStateAbbr(rawRegion, regionCode) : rawRegion.slice(0, 24);
    const regionLabel =
      country === 'BR'
        ? `${city} - ${stateShort}`.slice(0, 120)
        : `${city}, ${stateShort} (${country})`.slice(0, 120);

    return {
      city,
      region: rawRegion.slice(0, 80),
      country,
      regionLabel,
    };
  }

  // Secondary fallback: ipapi.co
  const secondary = await fetchJsonWithTimeout('https://ipapi.co/json/');
  if (secondary && typeof secondary.city === 'string' && secondary.city.trim()) {
    const city = secondary.city.trim().slice(0, 80);
    const rawRegion = typeof secondary.region === 'string' && secondary.region.trim() ? secondary.region.trim() : 'Brasil';
    const regionCode = typeof secondary.region_code === 'string' ? secondary.region_code : undefined;
    const country =
      typeof secondary.country_code === 'string' && secondary.country_code.trim().length >= 2
        ? secondary.country_code.trim().toUpperCase().slice(0, 60)
        : 'BR';
    const stateShort = country === 'BR' ? normalizeStateAbbr(rawRegion, regionCode) : rawRegion.slice(0, 24);
    const regionLabel =
      country === 'BR'
        ? `${city} - ${stateShort}`.slice(0, 120)
        : `${city}, ${stateShort} (${country})`.slice(0, 120);

    return {
      city,
      region: rawRegion.slice(0, 80),
      country,
      regionLabel,
    };
  }

  return fallbackGeoFromTimezone();
}

export function isLikelyAutomatedBot(): boolean {
  if (typeof navigator === 'undefined') return true;
  const ua = navigator.userAgent.toLowerCase();
  return /bot|crawler|spider|slurp|bingpreview|googlebot|lighthouse|headlesschrome/.test(ua);
}
