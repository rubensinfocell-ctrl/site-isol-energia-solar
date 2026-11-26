import { FormEvent, useMemo, useState } from 'react';
import { MessageCircle, Check, Copy, ArrowUpRight } from 'lucide-react';
import { ISOL_CONTACT, buildWhatsAppUrl } from '../data/isolData';

type PropertyType = 'Residencial' | 'Comercial' | 'Rural / Irrigação' | 'Industrial';

const PROPERTY_TYPES: PropertyType[] = [
  'Residencial',
  'Comercial',
  'Rural / Irrigação',
  'Industrial',
];

const ROOF_TYPES = [
  'Telha Cerâmica',
  'Telha Metálica / Zinco',
  'Fibrocimento',
  'Laje / Telhado Embutido',
  'Estrutura de Solo (Usina)',
];

function formatPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function QuoteSection() {
  const [propertyType, setPropertyType] = useState<PropertyType>('Residencial');
  const [monthlyBill, setMonthlyBill] = useState<number>(650);
  const [resAcCount, setResAcCount] = useState<number>(1);
  const [appliedCaixaPreset, setAppliedCaixaPreset] = useState<boolean>(false);
  const [roofType, setRoofType] = useState<string>('Telha Cerâmica');
  const [cityNeighborhood, setCityNeighborhood] = useState<string>('Iguatu - CE');
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [errorMsg, setErrorMsg] = useState<string>('');
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const caixaMinKwh = 410 + (resAcCount - 1) * 200;
  const caixaMaxKwh = 460 + (resAcCount - 1) * 200;

  function applyCaixaReference(acQuantity: number) {
    setResAcCount(acQuantity);
    setAppliedCaixaPreset(true);
    const minKwh = 410 + (acQuantity - 1) * 200;
    const maxKwh = 460 + (acQuantity - 1) * 200;
    const avgKwh = Math.round((minKwh + maxKwh) / 2);
    // Estimate matching Enel CE monthly bill (tariff ~R$ 0.98/kWh + taxa mínima ~R$ 65)
    const estimatedBill = Math.round((avgKwh * 0.98 + 65) / 10) * 10;
    setMonthlyBill(estimatedBill);
  }

  // Realistic solar engineering estimation for Iguatu - CE (HSP ~5.65 kWh/m2/day, Enel tariff ~R$ 0.98/kWh)
  const estimate = useMemo(() => {
    const safeBill = Math.max(150, monthlyBill);
    const tariff = 0.98;
    const minFee = propertyType === 'Residencial' ? 65 : 110;
    const targetBillOffset = Math.max(100, safeBill - minFee);
    const monthlyKwh = Math.round(targetBillOffset / tariff);

    // Performance ratio ~0.78 * 5.65 * 30 = ~132 kWh per kWp/month in Centro-Sul CE
    const kwhPerKwpMonth = 132;
    const rawKwp = monthlyKwh / kwhPerKwpMonth;
    const panels550w = Math.max(4, Math.ceil((rawKwp * 1000) / 550));
    const systemKwp = Number(((panels550w * 550) / 1000).toFixed(2));
    const actualMonthlyKwh = Math.round(systemKwp * kwhPerKwpMonth);
    const monthlySavings = Math.round(
      Math.min(safeBill * 0.9, actualMonthlyKwh * tariff * 0.9)
    );
    const annualSavings = monthlySavings * 12;
    const twentyFiveYearSavings = annualSavings * 25;
    const paybackYears = '1,5 a 3 anos';

    return {
      systemKwp,
      panels550w,
      actualMonthlyKwh,
      monthlySavings,
      annualSavings,
      twentyFiveYearSavings,
      paybackYears,
    };
  }, [monthlyBill, propertyType]);

  function composeQuoteMessage(): string {
    const lines = [
      'Olá, iSol Energia Solar! Gostaria de solicitar um orçamento personalizado:',
      '',
      `• Nome: ${fullName.trim()}`,
      `• WhatsApp/Telefone: ${phone.trim()}`,
      `• Tipo de Imóvel: ${propertyType}`,
      `• Localização: ${cityNeighborhood.trim()}`,
      `• Valor médio da conta de luz: R$ ${monthlyBill.toLocaleString('pt-BR')}/mês`,
      `• Tipo de telhado/estrutura: ${roofType}`,
      `• Estimativa do simulador: ${estimate.systemKwp.toFixed(2).replace('.', ',')} kWp (${estimate.panels550w} placas de 550W · ~${estimate.actualMonthlyKwh} kWh/mês)`,
    ];
    if (propertyType === 'Residencial' && appliedCaixaPreset) {
      lines.push(
        `• Perfil Residencial (Padrão Caixa): Casa completa + ${resAcCount} ar-condicionado(s) 12.000 BTUs Inverter (kit sugerido: ${caixaMinKwh} a ${caixaMaxKwh} kWh/mês)`
      );
    }
    if (notes.trim()) {
      lines.push(`• Observações: ${notes.trim()}`);
    }
    lines.push('', 'Aguardo o retorno da equipe técnica da iSol!');
    return lines.join('\n');
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    const phoneDigits = phone.replace(/\D/g, '');
    if (fullName.trim().length < 3) {
      setErrorMsg('Informe seu nome completo para prepararmos o orçamento.');
      return;
    }
    if (phoneDigits.length < 10) {
      setErrorMsg('Informe um número de WhatsApp ou telefone válido com DDD.');
      return;
    }
    if (monthlyBill < 150) {
      setErrorMsg('Informe um valor médio de conta de luz a partir de R$ 150.');
      return;
    }

    const message = composeQuoteMessage();
    const waUrl = buildWhatsAppUrl(message);
    setSubmittedMessage(message);
    setSubmittedUrl(waUrl);

    // Attempt opening WhatsApp directly via a synthetic anchor click while keeping
    // the visible confirmation card + direct link + copy button for iframe safety
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  }

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(submittedMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard fallback not needed
    }
  }

  return (
    <section id="orcamento" className="py-16 lg:py-24 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-medium text-[#0B228F] mb-2">
            Simulador e Orçamento Direto no WhatsApp
          </p>
          <h2
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            Peça seu orçamento sem compromisso direto com nossa equipe
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Ajuste o valor médio da sua fatura de energia para ver o dimensionamento
            preliminar para o sol de Iguatu e envie tudo pronto para o WhatsApp{' '}
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {ISOL_CONTACT.whatsappDisplay}
            </span>
            .
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Quote Form */}
          <div className="lg:col-span-7 bg-slate-50 rounded-2xl border border-slate-200 p-6 sm:p-8">
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {/* Property Type Buttons */}
              <div>
                <span className="block text-sm font-semibold text-slate-800 mb-2">
                  1. Onde será instalado o sistema?
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PROPERTY_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setPropertyType(type);
                        if (type !== 'Residencial') setAppliedCaixaPreset(false);
                      }}
                      className={`px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap truncate ${
                        propertyType === type
                          ? 'bg-[#0B228F] text-white border-[#0B228F]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Residential Casa Padrão Caixa Practical Preset */}
              {propertyType === 'Residencial' && (
                <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      Referência prática · Casa Padrão Caixa
                    </p>
                    <span className="font-mono text-xs font-semibold text-[#0B228F] tabular-nums">
                      Kit sugerido: {caixaMinKwh.toLocaleString('pt-BR')} a{' '}
                      {caixaMaxKwh.toLocaleString('pt-BR')} kWh/mês
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Para uma residência padrão Caixa completa — com geladeira, máquina de
                    lavar, TV, ventiladores, iluminação, ferro de passar e eletrodomésticos
                    essenciais — com{' '}
                    <strong className="font-semibold text-slate-900">
                      1 ar-condicionado de 12.000 BTUs Inverter
                    </strong>{' '}
                    em uso de até 12h por dia, indica-se um kit entre{' '}
                    <strong className="font-mono text-slate-900">410 e 460 kWh/mês</strong>.
                    Para cada ar-condicionado de 12.000 BTUs adicional de uso diário, some{' '}
                    <strong className="font-mono text-slate-900">+200 kWh/mês</strong>.
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-medium text-slate-600 mr-1">
                        Ares 12.000 BTUs:
                      </span>
                      {[1, 2, 3, 4, 5].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => applyCaixaReference(count)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                            resAcCount === count && appliedCaixaPreset
                              ? 'bg-[#0B228F] text-white border-[#0B228F]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {count} {count === 1 ? 'ar' : 'ares'}
                        </button>
                      ))}
                    </div>

                    {!appliedCaixaPreset && (
                      <button
                        type="button"
                        onClick={() => applyCaixaReference(resAcCount)}
                        className="text-xs font-semibold text-[#0B228F] hover:underline whitespace-nowrap"
                      >
                        Aplicar na simulação
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Monthly Bill Slider + Numeric Input */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="monthly-bill-input"
                    className="text-sm font-semibold text-slate-800"
                  >
                    2. Qual o valor médio mensal da sua conta de luz?
                  </label>
                  <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-lg px-3 py-1.5">
                    <span className="text-xs font-semibold text-slate-500">R$</span>
                    <input
                      id="monthly-bill-input"
                      type="number"
                      min={150}
                      max={50000}
                      step={50}
                      value={monthlyBill}
                      onChange={(e) => {
                        setAppliedCaixaPreset(false);
                        setMonthlyBill(Number(e.target.value) || 0);
                      }}
                      className="w-24 font-mono text-base font-bold text-[#0B228F] tabular-nums focus:outline-none text-right"
                    />
                  </div>
                </div>

                <input
                  type="range"
                  min={200}
                  max={8000}
                  step={50}
                  value={Math.min(8000, Math.max(200, monthlyBill))}
                  aria-label="Valor mensal da conta de energia elétrica"
                  onChange={(e) => {
                    setAppliedCaixaPreset(false);
                    setMonthlyBill(Number(e.target.value));
                  }}
                  className="w-full accent-[#F5911E] cursor-pointer"
                />
                <div className="mt-1 flex justify-between text-xs font-mono text-slate-500 tabular-nums">
                  <span>R$ 200</span>
                  <span>R$ 2.000</span>
                  <span>R$ 4.000</span>
                  <span>R$ 8.000+</span>
                </div>
              </div>

              {/* Roof & City */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="quote-roof"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Tipo de Telhado / Estrutura
                  </label>
                  <select
                    id="quote-roof"
                    value={roofType}
                    onChange={(e) => setRoofType(e.target.value)}
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B228F]"
                  >
                    {ROOF_TYPES.map((roof) => (
                      <option key={roof} value={roof}>
                        {roof}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="quote-city"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Cidade e Bairro
                  </label>
                  <input
                    id="quote-city"
                    type="text"
                    required
                    value={cityNeighborhood}
                    onChange={(e) => setCityNeighborhood(e.target.value)}
                    placeholder="Ex: Centro, Iguatu - CE"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B228F]"
                  />
                </div>
              </div>

              {/* Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="quote-name"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Seu Nome Completo
                  </label>
                  <input
                    id="quote-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Como devemos te chamar?"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B228F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quote-phone"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Seu WhatsApp (com DDD)
                  </label>
                  <input
                    id="quote-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                    placeholder="(88) 99999-0000"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-white font-mono text-sm text-slate-900 tabular-nums focus:outline-none focus:border-[#0B228F]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="quote-notes"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Observações (opcional)
                </label>
                <textarea
                  id="quote-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Pretendo instalar mais 2 ares-condicionados ou tenho interesse em financiamento."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B228F]"
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3"
                >
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 text-base font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                <MessageCircle className="w-5 h-5" />
                Enviar Pedido de Orçamento pelo WhatsApp
              </button>

              {submittedUrl && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <Check className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-emerald-950">
                        Resumo do orçamento pronto para envio!
                      </p>
                      <p className="text-xs text-emerald-800 mt-0.5">
                        Caso o WhatsApp não tenha aberto automaticamente, clique no botão
                        abaixo ou copie a mensagem pronta.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={submittedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                    >
                      Abrir WhatsApp {ISOL_CONTACT.whatsappDisplay}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={handleCopySummary}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-900 bg-white border border-emerald-300 hover:bg-emerald-100 rounded-lg transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copied ? 'Resumo copiado' : 'Copiar resumo'}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>

          {/* Real-Time Technical Estimate Summary */}
          <div className="lg:col-span-5 bg-[#07144D] text-white rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-medium text-amber-300">
                Prévia de Dimensionamento · Irradiação Iguatu - CE
              </p>
              <h3 className="mt-1.5 text-2xl font-bold text-white">
                Economia estimada para sua fatura
              </h3>
              <p className="mt-1.5 text-sm text-slate-300">
                Baseado em conta média de{' '}
                <span className="font-mono font-semibold text-white tabular-nums">
                  R$ {monthlyBill.toLocaleString('pt-BR')}/mês
                </span>{' '}
                ({propertyType}).
              </p>
            </div>

            <div className="py-5 border-y border-white/15">
              <p className="text-xs text-slate-300">Economia anual estimada</p>
              <p className="mt-1 font-mono text-4xl font-bold text-[#F5911E] tabular-nums tracking-tight">
                R$ {estimate.annualSavings.toLocaleString('pt-BR')}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Cerca de{' '}
                <span className="font-mono font-semibold text-white tabular-nums">
                  R$ {estimate.monthlySavings.toLocaleString('pt-BR')}/mês
                </span>{' '}
                economizados na fatura Enel.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div>
                <p className="text-xs text-slate-400">Potência Sugerida</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-white tabular-nums">
                  {estimate.systemKwp.toFixed(2).replace('.', ',')} kWp
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Placas (550W)</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-white tabular-nums">
                  {estimate.panels550w} módulos
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Geração Mensal</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-sky-300 tabular-nums">
                  {estimate.actualMonthlyKwh.toLocaleString('pt-BR')} kWh
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Retorno Estimado</p>
                <p className="mt-0.5 font-mono text-lg font-semibold text-emerald-300 tabular-nums">
                  {estimate.paybackYears}
                </p>
              </div>
            </div>

            <div className="pt-5 border-t border-white/15 space-y-2 text-xs text-slate-300 leading-relaxed">
              <p>
                Economia acumulada estimada em 25 anos:{' '}
                <span className="font-mono font-semibold text-white tabular-nums">
                  R$ {estimate.twentyFiveYearSavings.toLocaleString('pt-BR')}
                </span>
                .
              </p>
              <p className="text-slate-400">
                * Os valores acima são estimativas referenciais. O orçamento oficial inclui
                análise da sua fatura Enel, visita técnica e proposta detalhada com opções
                de pagamento e financiamento.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
