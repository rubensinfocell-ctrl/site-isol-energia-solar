import { MapPin, Phone, MessageCircle, Clock, ExternalLink } from 'lucide-react';
import { ISOL_CONTACT, buildWhatsAppUrl } from '../data/isolData';

export function StoreLocationSection() {
  const visitWhatsAppUrl = buildWhatsAppUrl(
    'Olá, iSol Energia Solar! Gostaria de agendar uma visita à loja no Magno Center em Iguatu.'
  );

  return (
    <section id="loja" className="py-16 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left column: Store Information */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
            <div>
              <p className="text-sm font-medium text-[#0B228F] mb-2">
                Visite Nossa Loja Física
              </p>
              <h2
                className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
                style={{ textWrap: 'balance' }}
              >
                Atendimento presencial no Centro de Iguatu
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Traga sua última fatura de energia elétrica para tomar um café conosco e
                receber um estudo personalizado com nossa equipe técnica.
              </p>
            </div>

            <div className="space-y-5 divide-y divide-slate-200 border-y border-slate-200 py-5">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#0B228F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Endereço da Loja</p>
                  <p className="mt-1 text-sm sm:text-base font-semibold text-slate-900">
                    {ISOL_CONTACT.addressLine1}
                  </p>
                  <p className="text-sm text-slate-600">{ISOL_CONTACT.addressLine2}</p>
                </div>
              </div>

              <div className="pt-5 flex items-start gap-3.5">
                <MessageCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    WhatsApp para Orçamentos
                  </p>
                  <a
                    href={visitWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block font-mono text-base sm:text-lg font-bold text-[#0B228F] hover:underline tabular-nums"
                  >
                    {ISOL_CONTACT.whatsappDisplay}
                  </a>
                </div>
              </div>

              <div className="pt-5 flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-[#0B228F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Telefone da Loja
                  </p>
                  <a
                    href={`tel:${ISOL_CONTACT.storePhoneRaw}`}
                    className="mt-1 inline-block font-mono text-base sm:text-lg font-bold text-slate-900 hover:text-[#0B228F] tabular-nums"
                  >
                    {ISOL_CONTACT.storePhoneDisplay}
                  </a>
                </div>
              </div>

              <div className="pt-5 flex items-start gap-3.5">
                <Clock className="w-5 h-5 text-[#0B228F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Horário de Funcionamento
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {ISOL_CONTACT.hours}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={ISOL_CONTACT.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Abrir Rota no Google Maps
                <ExternalLink className="w-4 h-4" />
              </a>

              <a
                href={`tel:${ISOL_CONTACT.storePhoneRaw}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Phone className="w-4 h-4" />
                Ligar para a Loja
              </a>
            </div>
          </div>

          {/* Right column: Map Embed centered on Centro, Iguatu - CE */}
          <div className="lg:col-span-7 flex flex-col rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[380px]">
            <iframe
              title="Localização da loja iSol Energia Solar — Magno Center, Centro, Iguatu - Ceará"
              src="https://www.openstreetmap.org/export/embed.html?bbox=-39.3065%2C-6.3655%2C-39.2905%2C-6.3535&layer=mapnik&marker=-6.3595%2C-39.2985"
              className="w-full flex-1 min-h-[360px] border-0"
              loading="lazy"
            />
            <div className="bg-slate-50 border-t border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>
                Magno Center — Loja G · Rua Virgílio Correia, nº 42 · Centro, Iguatu - CE
              </span>
              <a
                href={ISOL_CONTACT.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0B228F] hover:underline whitespace-nowrap"
              >
                Ver mapa ampliado
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
