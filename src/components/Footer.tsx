import { Lock } from 'lucide-react';
import { ISOL_CONTACT, buildWhatsAppUrl } from '../data/isolData';
import { useFirebase } from '../context/FirebaseContext';

export function Footer() {
  const { isAdmin, setAdminDrawerOpen } = useFirebase();
  const year = new Date().getFullYear();
  const waHref = buildWhatsAppUrl(
    'Olá, iSol Energia Solar! Acessei o site e gostaria de falar com a equipe.'
  );

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-800">
          <div className="md:col-span-5 space-y-4">
            <a href="#inicio" className="inline-block bg-white rounded-lg p-2">
              <img
                src={ISOL_CONTACT.logoUrl}
                alt="iSol Energia Solar"
                referrerPolicy="no-referrer"
                className="h-10 w-auto object-contain"
              />
            </a>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              A primeira empresa de energia solar do Centro-Sul do Ceará, com mais de
              1.500 clientes atendidos nas áreas residencial, comercial e industrial e
              equipe completa em Iguatu.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Navegação</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <a href="#sobre" className="hover:text-white transition-colors">
                  Nossa História
                </a>
              </li>
              <li>
                <a href="#como-funciona" className="hover:text-white transition-colors">
                  Como Funciona
                </a>
              </li>
              <li>
                <a href="#instalacoes" className="hover:text-white transition-colors">
                  Instalações de Clientes
                </a>
              </li>
              <li>
                <a href="#orcamento" className="hover:text-white transition-colors">
                  Pedir Orçamento
                </a>
              </li>
              <li>
                <a href="#duvidas" className="hover:text-white transition-colors">
                  Dúvidas Frequentes
                </a>
              </li>
              <li>
                <a href="#loja" className="hover:text-white transition-colors">
                  Endereço da Loja
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Loja e Contato</h3>
            <a
              href={ISOL_CONTACT.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-sm text-slate-400 hover:text-white leading-relaxed transition-colors"
            >
              {ISOL_CONTACT.addressLine1}
              <br />
              {ISOL_CONTACT.addressLine2}
            </a>
            <div className="pt-1 space-y-1 text-sm">
              <p>
                WhatsApp Orçamentos:{' '}
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-amber-300 hover:underline tabular-nums"
                >
                  {ISOL_CONTACT.whatsappDisplay}
                </a>
              </p>
              <p>
                Telefone Loja:{' '}
                <a
                  href={`tel:${ISOL_CONTACT.storePhoneRaw}`}
                  className="font-mono text-white hover:underline tabular-nums"
                >
                  {ISOL_CONTACT.storePhoneDisplay}
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {year} {ISOL_CONTACT.brandName}. Todos os direitos reservados.
          </p>
          <div className="flex items-center gap-4">
            <span>Iguatu — Ceará · CEP 63.500-035</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setAdminDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              {isAdmin ? 'Painel do Administrador' : 'Área do Administrador'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
