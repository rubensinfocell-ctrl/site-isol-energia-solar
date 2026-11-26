import { useMemo, useState } from 'react';
import { ChevronDown, Search, MessageCircle } from 'lucide-react';
import { FAQ_ITEMS, FaqItem, ISOL_CONTACT, buildWhatsAppUrl } from '../data/isolData';

const FAQ_CATEGORIES: Array<'Todas' | FaqItem['category']> = [
  'Todas',
  'Economia e Lei',
  'Funcionamento',
  'Instalação',
  'Manutenção',
];

export function FaqSection() {
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | FaqItem['category']>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0].id);

  const filteredFaq = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchesCat =
        selectedCategory === 'Todas' || item.category === selectedCategory;
      const matchesText =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q);
      return matchesCat && matchesText;
    });
  }, [selectedCategory, searchQuery]);

  const askWhatsAppHref = buildWhatsAppUrl(
    'Olá, equipe iSol Energia Solar! Tenho uma dúvida sobre energia solar e gostaria de conversar com um especialista.'
  );

  return (
    <section id="duvidas" className="py-16 lg:py-24 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left column: Intro + Search + Direct Help */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            <div>
              <p className="text-sm font-medium text-[#0B228F] mb-2">
                Tire Suas Dúvidas
              </p>
              <h2
                className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
                style={{ textWrap: 'balance' }}
              >
                Perguntas frequentes sobre energia solar
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Respostas claras sobre a conta da Enel Ceará, Lei 14.300, manutenção e
                instalação sem linguagem complicada.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar dúvida (ex: Enel, financiamento, chuva)..."
                aria-label="Buscar nas perguntas frequentes"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0B228F]"
              />
            </div>

            {/* Contextual WhatsApp Support Box */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
              <p className="text-sm font-bold text-slate-900">
                Ficou com alguma dúvida específica sobre o seu imóvel?
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                Nossos consultores em Iguatu analisam a sua conta de luz e explicam cada
                detalhe sem compromisso.
              </p>
              <a
                href={askWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full px-4 py-3 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] rounded-xl transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Perguntar no WhatsApp {ISOL_CONTACT.whatsappDisplay}
              </a>
            </div>
          </div>

          {/* Right column: Category filter + Accordion */}
          <div className="lg:col-span-8 space-y-5">
            <div
              role="group"
              aria-label="Filtrar dúvidas por tema"
              className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/75 rounded-xl w-fit"
            >
              {FAQ_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filteredFaq.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
                <p className="text-base font-semibold text-slate-900">
                  Nenhuma pergunta encontrada para “{searchQuery}”.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('Todas');
                  }}
                  className="mt-3 text-sm font-semibold text-[#0B228F] hover:underline"
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200">
                {filteredFaq.map((item) => {
                  const isOpen = openId === item.id;
                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenId(isOpen ? '' : item.id)}
                        className="w-full px-6 py-5 text-left flex items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                      >
                        <div>
                          <span className="block text-xs font-medium text-slate-500 mb-1">
                            {item.category}
                          </span>
                          <span className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                            {item.question}
                          </span>
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 text-slate-500 shrink-0 mt-1 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#0B228F]' : ''
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="px-6 pb-6 text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
