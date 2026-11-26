import { ArrowRight } from 'lucide-react';
import { ISOL_CONTACT } from '../data/isolData';

const AREAS_DE_ATUACAO = [
  {
    num: '01',
    title: 'Energia Solar Residencial',
    description:
      'Projetos sob medida para casas e condomínios em Iguatu e região, trazendo conforto térmico com ar-condicionado ligado e economia de até 90% na conta de luz.',
  },
  {
    num: '02',
    title: 'Energia Solar Comercial',
    description:
      'Soluções de alto rendimento para supermercados, lojas, clínicas, restaurantes e escritórios, reduzindo um dos maiores custos fixos do negócio logo nos primeiros meses.',
  },
  {
    num: '03',
    title: 'Energia Solar Industrial',
    description:
      'Engenharia fotovoltaica de médio e grande porte para fábricas, galpões, agroindústrias e demandas em média tensão, com dimensionamento técnico de alta precisão.',
  },
  {
    num: '04',
    title: 'Equipe Completa de Ponta a Ponta',
    description:
      'Time próprio formado por consultores, engenheiros eletricistas, instaladores certificados e pós-venda presencial — sem terceirização improvisada.',
  },
];

export function AboutSection() {
  return (
    <section
      id="sobre"
      className="py-16 lg:py-24 bg-slate-50 border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left editorial story column */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-sm font-medium text-[#0B228F] mb-2">
                Nossa História em Iguatu
              </p>
              <h2
                className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                A primeira empresa de energia solar do Centro-Sul do Ceará
              </h2>
            </div>

            <p className="text-base text-slate-600 leading-relaxed">
              A iSol Energia Solar construiu sua trajetória lado a lado com o
              desenvolvimento de Iguatu e de todo o Centro-Sul cearense. Com mais
              de <strong className="font-semibold text-slate-900">1.500 clientes atendidos</strong>,
              carregamos o compromisso de entregar projetos seguros, duráveis e
              com suporte próximo sempre que você precisar.
            </p>

            <p className="text-base text-slate-600 leading-relaxed">
              Atuamos em todas as áreas — residencial, comercial e industrial —
              com uma equipe completa preparada para cuidar de cada etapa: visita
              técnica, projeto de engenharia, instalação, homologação junto à Enel
              e acompanhamento pós-instalação na nossa loja no Magno Center.
            </p>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-6">
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0B228F] tabular-nums">
                  +1.500
                </p>
                <p className="text-xs sm:text-sm font-medium text-slate-600">
                  Clientes no Centro-Sul do CE
                </p>
              </div>
              <div className="h-10 w-px bg-slate-200" aria-hidden="true" />
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  1ª
                </p>
                <p className="text-xs sm:text-sm font-medium text-slate-600">
                  Pioneira da região em Iguatu
                </p>
              </div>
            </div>

            <div className="pt-2">
              <a
                href="#orcamento"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B228F] hover:text-[#081A6E] transition-colors"
              >
                Falar com a equipe da {ISOL_CONTACT.brandName}
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Right numbered capabilities grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {AREAS_DE_ATUACAO.map((area) => (
              <div
                key={area.num}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-[#F5911E] tabular-nums">
                    {area.num}.
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">
                    {area.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    {area.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
