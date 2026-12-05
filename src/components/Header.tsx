import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ISOL_CONTACT } from '../data/isolData';

const NAV_LINKS: Array<{
  label: string;
  href: string;
  external?: boolean;
  isLiveRadio?: boolean;
}> = [
  { label: 'Como Funciona', href: '#como-funciona' },
  { label: 'Instalações', href: '#instalacoes' },
  { label: 'Orçamento', href: '#orcamento' },
  { label: 'Dúvidas', href: '#duvidas' },
  { label: 'Loja', href: '#loja' },
  {
    label: 'Rádio iSol ao vivo',
    href: 'https://gazeta-sonora.ai.studio',
    external: true,
    isLiveRadio: true,
  },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single clean brand mark */}
        <a
          href="#inicio"
          aria-label="iSol Energia Solar — Início"
          className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B228F] rounded-md"
        >
          <img
            src={ISOL_CONTACT.logoUrl}
            alt="Logomarca iSol Energia Solar"
            referrerPolicy="no-referrer"
            className="h-10 sm:h-11 w-auto object-contain"
          />
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-slate-600"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noopener noreferrer' : undefined}
              className={
                link.isLiveRadio
                  ? 'whitespace-nowrap shrink-0 px-3.5 py-1.5 rounded-lg text-white font-semibold animate-radio-green hover:bg-green-700 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600'
                  : 'whitespace-nowrap shrink-0 py-1 hover:text-[#0B228F] border-b-2 border-transparent hover:border-[#F5911E] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B228F]'
              }
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary CTA (desktop) + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#orcamento"
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B228F]"
          >
            Pedir Orçamento
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-5 space-y-1">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noopener noreferrer' : undefined}
              onClick={() => setMobileOpen(false)}
              className={
                link.isLiveRadio
                  ? 'block px-3.5 py-3 text-base font-semibold text-white text-center rounded-lg animate-radio-green hover:bg-green-700 transition-colors mt-2'
                  : 'block px-3 py-3 text-base font-medium text-slate-700 hover:text-[#0B228F] hover:bg-slate-50 rounded-lg transition-colors'
              }
            >
              {link.label}
            </a>
          ))}
          <div className="pt-3">
            <a
              href="#orcamento"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center w-full px-5 py-3 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] rounded-lg transition-colors"
            >
              Pedir Orçamento
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
