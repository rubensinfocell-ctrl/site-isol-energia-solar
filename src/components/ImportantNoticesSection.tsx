import { MessageCircle, Plus, Eye, EyeOff, Trash2 } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { buildWhatsAppUrl } from '../data/isolData';

export function ImportantNoticesSection() {
  const {
    notices,
    isAdmin,
    setAdminDrawerOpen,
    toggleNoticeActive,
    deleteNotice,
  } = useFirebase();

  const visibleNotices = isAdmin ? notices : notices.filter((n) => n.active);

  // If there are no active notices and user is a public visitor, keep layout clean
  if (visibleNotices.length === 0 && !isAdmin) {
    return null;
  }

  return (
    <section
      id="avisos"
      className="py-10 lg:py-12 bg-amber-50/70 border-b border-amber-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold text-[#0B228F]">
              Comunicados Oficiais · iSol Energia Solar
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Informações Importantes e Novidades
            </h2>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setAdminDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Gerenciar Avisos
            </button>
          )}
        </div>

        {visibleNotices.length === 0 ? (
          <div className="rounded-2xl bg-white border border-amber-200 p-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              Nenhum aviso publicado ainda. Use o painel administrativo para divulgar
              promoções, avisos de feriado, taxas de financiamento ou comunicados da Enel.
            </p>
            <button
              type="button"
              onClick={() => setAdminDrawerOpen(true)}
              className="px-4 py-2 text-sm font-semibold text-[#0B228F] border border-[#0B228F] hover:bg-[#0B228F] hover:text-white rounded-lg transition-colors whitespace-nowrap"
            >
              Publicar primeiro aviso
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleNotices.map((notice) => {
              const waHref = buildWhatsAppUrl(
                notice.ctaWhatsAppText ||
                  `Olá, iSol Energia Solar! Vi o comunicado "${notice.title}" no site e gostaria de mais informações.`
              );

              return (
                <article
                  key={notice.id}
                  className={`rounded-2xl bg-white border p-5 sm:p-6 flex flex-col justify-between transition-opacity ${
                    notice.active
                      ? 'border-amber-200/90'
                      : 'border-slate-200 opacity-70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 mb-2">
                      <span>
                        {notice.category}
                        {!notice.active ? ' · Oculto para clientes' : ''}
                      </span>

                      {isAdmin && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleNoticeActive(notice.id, !notice.active)}
                            aria-label={
                              notice.active ? 'Ocultar aviso' : 'Reativar aviso'
                            }
                            title={notice.active ? 'Ocultar para clientes' : 'Mostrar para clientes'}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            {notice.active ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteNotice(notice.id)}
                            aria-label={`Excluir aviso ${notice.title}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      {notice.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {notice.content}
                    </p>
                  </div>

                  {notice.ctaLabel && (
                    <div className="mt-5 pt-4 border-t border-slate-100">
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        {notice.ctaLabel}
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
