import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  X,
  Lock,
  LogOut,
  Megaphone,
  Sun,
  Film,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  Check,
  SlidersHorizontal,
  BarChart3,
} from 'lucide-react';
import { NoticeCategory, useFirebase } from '../context/FirebaseContext';
import {
  InstallationCategory,
  PRESET_INSTALL_IMAGES,
} from '../data/isolData';
import { BOOTSTRAP_ADMIN_EMAIL, compressImageToDataUrl } from '../firebase';
import { AdminAnalyticsTab } from './AdminAnalyticsTab';

type AdminTab = 'acessos' | 'avisos' | 'instalacoes' | 'videos';

function extractYouTubeEmbed(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith('/embed/')) return url;
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function AdminDrawer() {
  const {
    user,
    isAdmin,
    authError,
    adminDrawerOpen,
    setAdminDrawerOpen,
    signInAsAdmin,
    signOutAdmin,
    notices,
    cloudInstallations,
    cloudVideos,
    siteVisits,
    visitsLoading,
    visitsError,
    refreshSiteVisits,
    createNotice,
    toggleNoticeActive,
    deleteNotice,
    createInstallation,
    toggleInstallationPublished,
    deleteInstallation,
    createVideo,
    deleteVideo,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<AdminTab>('acessos');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (adminDrawerOpen && isAdmin && activeTab === 'acessos') {
      void refreshSiteVisits();
    }
  }, [adminDrawerOpen, isAdmin, activeTab, refreshSiteVisits]);

  // Notice Form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<NoticeCategory>('Aviso');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeCtaLabel, setNoticeCtaLabel] = useState('Falar no WhatsApp');
  const [noticeCtaText, setNoticeCtaText] = useState('');

  // Installation Form
  const [instTitle, setInstTitle] = useState('');
  const [instClient, setInstClient] = useState('');
  const [instLocation, setInstLocation] = useState('Iguatu - CE');
  const [instCategory, setInstCategory] = useState<InstallationCategory>('Residencial');
  const [instPower, setInstPower] = useState('6.6');
  const [instPanels, setInstPanels] = useState('12');
  const [instKwh, setInstKwh] = useState('840');
  const [instSavings, setInstSavings] = useState('820');
  const [instRoof, setInstRoof] = useState('Telha Cerâmica');
  const [instDesc, setInstDesc] = useState('');
  const [instTestimonial, setInstTestimonial] = useState('');
  const [instImage, setInstImage] = useState(PRESET_INSTALL_IMAGES[0].url);
  const [instFileName, setInstFileName] = useState('');

  // Video Form
  const [vidTitle, setVidTitle] = useState('');
  const [vidCategory, setVidCategory] = useState<'Residencial' | 'Comercial' | 'Educativo'>('Educativo');
  const [vidUrl, setVidUrl] = useState('');
  const [vidDesc, setVidDesc] = useState('');

  function flashSuccess(msg: string) {
    setFeedback(msg);
    setErrorMsg('');
    window.setTimeout(() => setFeedback(''), 3500);
  }

  async function handleNoticeSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (noticeTitle.trim().length < 3 || noticeContent.trim().length < 5) {
      setErrorMsg('Preencha um título e a mensagem do aviso.');
      return;
    }
    setBusy(true);
    try {
      await createNotice({
        title: noticeTitle,
        category: noticeCategory,
        content: noticeContent,
        active: true,
        ctaLabel: noticeCtaLabel.trim() || undefined,
        ctaWhatsAppText: noticeCtaText.trim() || undefined,
      });
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeCtaText('');
      flashSuccess('Aviso publicado no site para todos os clientes!');
    } catch {
      setErrorMsg('Erro ao publicar aviso. Verifique sua conexão e tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  async function handleInstPhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setInstImage(compressed);
      setInstFileName(file.name);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao processar foto.');
    } finally {
      setBusy(false);
    }
  }

  async function handleInstSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const parsedPower = parseFloat(instPower.replace(',', '.'));
    const parsedKwh = parseInt(instKwh, 10);
    const parsedSavings = parseInt(instSavings, 10);
    const parsedPanels = parseInt(instPanels, 10);

    if (instTitle.trim().length < 3 || instDesc.trim().length < 5) {
      setErrorMsg('Preencha o título e a descrição da instalação.');
      return;
    }
    if (Number.isNaN(parsedPower) || parsedPower <= 0 || Number.isNaN(parsedKwh) || parsedKwh <= 0) {
      setErrorMsg('Informe valores numéricos válidos para kWp e geração mensal.');
      return;
    }

    const monthYear = new Date().toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric',
    });
    const completedDate = monthYear.charAt(0).toUpperCase() + monthYear.slice(1);

    setBusy(true);
    try {
      await createInstallation({
        title: instTitle,
        clientName: instClient.trim() || 'Cliente iSol',
        location: instLocation.trim() || 'Iguatu - CE',
        category: instCategory,
        powerKwp: parsedPower,
        monthlyKwh: parsedKwh,
        monthlySavingsBrl: Number.isNaN(parsedSavings)
          ? Math.round(parsedKwh * 0.9)
          : parsedSavings,
        panelsCount: Number.isNaN(parsedPanels)
          ? Math.max(4, Math.round((parsedPower * 1000) / 550))
          : parsedPanels,
        roofType: instRoof.trim() || 'Telha Cerâmica',
        completedDate,
        description: instDesc,
        testimonial: instTestimonial.trim() || undefined,
        imageUrl: instImage,
      });
      setInstTitle('');
      setInstClient('');
      setInstDesc('');
      setInstTestimonial('');
      setInstFileName('');
      setInstImage(PRESET_INSTALL_IMAGES[0].url);
      flashSuccess('Instalação publicada na nuvem e visível para todos!');
    } catch {
      setErrorMsg('Erro ao publicar instalação. Verifique os dados e tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVideoSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (vidTitle.trim().length < 3 || vidDesc.trim().length < 5) {
      setErrorMsg('Preencha o título e a descrição do vídeo.');
      return;
    }
    const embed = extractYouTubeEmbed(vidUrl.trim());
    if (!embed) {
      setErrorMsg('Informe um link válido do YouTube (ex: https://youtu.be/... ou youtube.com/watch?v=...).');
      return;
    }
    const monthYear = new Date().toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric',
    });
    const publishedDate = monthYear.charAt(0).toUpperCase() + monthYear.slice(1);

    setBusy(true);
    try {
      await createVideo({
        title: vidTitle,
        subtitle: 'Vídeo publicado pela equipe iSol',
        category: vidCategory,
        durationLabel: 'Vídeo YouTube',
        publishedDate,
        type: 'youtube',
        videoUrl: embed,
        description: vidDesc,
      });
      setVidTitle('');
      setVidUrl('');
      setVidDesc('');
      flashSuccess('Vídeo publicado na nuvem para todos os clientes!');
    } catch {
      setErrorMsg('Erro ao publicar vídeo. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* Compact admin shortcut button visible ONLY when signed in as Admin */}
      {isAdmin && !adminDrawerOpen && (
        <button
          type="button"
          onClick={() => setAdminDrawerOpen(true)}
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] rounded-xl shadow-lg border border-white/15 transition-colors whitespace-nowrap"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#F5911E]" />
          Painel Admin iSol
        </button>
      )}

      {/* Slide-over Admin Drawer */}
      {adminDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-drawer-title"
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-xs"
        >
          <div className="w-full max-w-2xl bg-white text-slate-900 h-full flex flex-col shadow-2xl">
            {/* Drawer Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 id="admin-drawer-title" className="text-lg font-bold text-slate-900">
                  Controle do Administrador · iSol
                </h2>
                <p className="text-xs text-slate-500">
                  {isAdmin && user?.email
                    ? `Conectado como ${user.email}`
                    : 'Acesso restrito à equipe autorizada'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={signOutAdmin}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sair
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAdminDrawerOpen(false)}
                  aria-label="Fechar painel administrativo"
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {!isAdmin ? (
                <div className="py-10 text-center space-y-5 max-w-sm mx-auto">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-[#0B228F]">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-slate-900">
                      Login do Administrador
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Entre com a conta Google autorizada ({BOOTSTRAP_ADMIN_EMAIL}) para
                      publicar novas instalações de clientes, vídeos e avisos importantes
                      visíveis para todos os visitantes.
                    </p>
                  </div>

                  {authError && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3"
                    >
                      {authError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={signInAsAdmin}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] rounded-xl transition-colors"
                  >
                    Entrar com Conta Google
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Tab Switcher */}
                  <div
                    role="tablist"
                    className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl"
                  >
                    {(
                      [
                        { id: 'acessos', label: 'Acessos', icon: BarChart3 },
                        { id: 'avisos', label: 'Avisos', icon: Megaphone },
                        { id: 'instalacoes', label: 'Obras', icon: Sun },
                        { id: 'videos', label: 'Vídeos', icon: Film },
                      ] as const
                    ).map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === id}
                        onClick={() => {
                          setActiveTab(id);
                          setErrorMsg('');
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          activeTab === id
                            ? 'bg-white text-[#0B228F] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {label}
                      </button>
                    ))}
                  </div>

                  {feedback && (
                    <div
                      role="status"
                      className="flex items-center gap-2 text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3"
                    >
                      <Check className="w-4 h-4 shrink-0" />
                      {feedback}
                    </div>
                  )}

                  {errorMsg && (
                    <p
                      role="alert"
                      className="text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3"
                    >
                      {errorMsg}
                    </p>
                  )}

                  {/* TAB 0: SITE MONITORING / ANALYTICS */}
                  {activeTab === 'acessos' && (
                    <AdminAnalyticsTab
                      visits={siteVisits}
                      loading={visitsLoading}
                      error={visitsError}
                      onRefresh={() => {
                        void refreshSiteVisits();
                      }}
                    />
                  )}

                  {/* TAB 1: IMPORTANT NOTICES */}
                  {activeTab === 'avisos' && (
                    <div className="space-y-6">
                      <form
                        onSubmit={handleNoticeSubmit}
                        className="space-y-4 pb-6 border-b border-slate-200"
                      >
                        <h3 className="text-base font-bold text-slate-900">
                          Publicar Informação Importante / Aviso
                        </h3>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Categoria
                          </label>
                          <select
                            value={noticeCategory}
                            onChange={(e) =>
                              setNoticeCategory(e.target.value as NoticeCategory)
                            }
                            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0B228F]"
                          >
                            <option value="Aviso">Aviso</option>
                            <option value="Promoção">Promoção</option>
                            <option value="Financiamento">Financiamento</option>
                            <option value="Enel Ceará">Enel Ceará</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Título do Comunicado
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={140}
                            value={noticeTitle}
                            onChange={(e) => setNoticeTitle(e.target.value)}
                            placeholder="Ex: Condição especial de financiamento solar em até 72x"
                            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Mensagem / Detalhes
                          </label>
                          <textarea
                            rows={3}
                            required
                            maxLength={1200}
                            value={noticeContent}
                            onChange={(e) => setNoticeContent(e.target.value)}
                            placeholder="Escreva a informação importante que aparecerá no destaque do site..."
                            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Botão WhatsApp (opcional)
                            </label>
                            <input
                              type="text"
                              maxLength={60}
                              value={noticeCtaLabel}
                              onChange={(e) => setNoticeCtaLabel(e.target.value)}
                              placeholder="Ex: Aproveitar no WhatsApp"
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Texto pré-preenchido (opcional)
                            </label>
                            <input
                              type="text"
                              maxLength={300}
                              value={noticeCtaText}
                              onChange={(e) => setNoticeCtaText(e.target.value)}
                              placeholder="Ex: Quero saber da condição..."
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={busy}
                          className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] disabled:opacity-60 rounded-xl transition-colors"
                        >
                          {busy ? 'Publicando...' : 'Publicar Aviso no Site'}
                        </button>
                      </form>

                      <div className="space-y-3">
                        <h4 className="text-xs font-semibold text-slate-500">
                          Avisos Cadastrados na Nuvem ({notices.length})
                        </h4>
                        {notices.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            Nenhum aviso publicado no momento.
                          </p>
                        ) : (
                          notices.map((n) => (
                            <div
                              key={n.id}
                              className="rounded-xl border border-slate-200 p-3.5 flex items-start justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs text-slate-500">
                                  {n.category} · {n.active ? 'Visível no site' : 'Oculto'}
                                </p>
                                <p className="text-sm font-bold text-slate-900 truncate">
                                  {n.title}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => toggleNoticeActive(n.id, !n.active)}
                                  title={n.active ? 'Ocultar' : 'Mostrar'}
                                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                                >
                                  {n.active ? (
                                    <EyeOff className="w-4 h-4" />
                                  ) : (
                                    <Eye className="w-4 h-4" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteNotice(n.id)}
                                  title="Excluir"
                                  className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: INSTALLATIONS */}
                  {activeTab === 'instalacoes' && (
                    <div className="space-y-6">
                      <form
                        onSubmit={handleInstSubmit}
                        className="space-y-3.5 pb-6 border-b border-slate-200"
                      >
                        <h3 className="text-base font-bold text-slate-900">
                          Nova Instalação de Cliente
                        </h3>

                        <input
                          type="text"
                          required
                          maxLength={140}
                          value={instTitle}
                          onChange={(e) => setInstTitle(e.target.value)}
                          placeholder="Título da obra (ex: Residência Bairro Planalto)"
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                        />

                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="text"
                            maxLength={100}
                            value={instClient}
                            onChange={(e) => setInstClient(e.target.value)}
                            placeholder="Nome do cliente"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                          />
                          <input
                            type="text"
                            required
                            maxLength={100}
                            value={instLocation}
                            onChange={(e) => setInstLocation(e.target.value)}
                            placeholder="Bairro, Cidade - CE"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <select
                            value={instCategory}
                            onChange={(e) =>
                              setInstCategory(e.target.value as InstallationCategory)
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0B228F]"
                          >
                            <option value="Residencial">Residencial</option>
                            <option value="Comercial">Comercial</option>
                            <option value="Industrial">Industrial</option>
                            <option value="Rural">Rural</option>
                          </select>
                          <input
                            type="text"
                            maxLength={80}
                            value={instRoof}
                            onChange={(e) => setInstRoof(e.target.value)}
                            placeholder="Tipo de telhado"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                          />
                        </div>

                        <div className="grid grid-cols-4 gap-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                              kWp
                            </label>
                            <input
                              type="text"
                              value={instPower}
                              onChange={(e) => setInstPower(e.target.value)}
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                              Placas
                            </label>
                            <input
                              type="number"
                              value={instPanels}
                              onChange={(e) => setInstPanels(e.target.value)}
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                              kWh/mês
                            </label>
                            <input
                              type="number"
                              value={instKwh}
                              onChange={(e) => setInstKwh(e.target.value)}
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                              R$/mês
                            </label>
                            <input
                              type="number"
                              value={instSavings}
                              onChange={(e) => setInstSavings(e.target.value)}
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono text-xs"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                            <Upload className="w-3.5 h-3.5 text-[#0B228F]" />
                            Enviar foto da obra (compactação automática)
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleInstPhotoChange}
                              className="sr-only"
                            />
                          </label>
                          {instFileName && (
                            <p className="mt-1 text-xs text-emerald-700 font-medium">
                              Foto pronta: {instFileName}
                            </p>
                          )}
                        </div>

                        <textarea
                          rows={2}
                          required
                          maxLength={1200}
                          value={instDesc}
                          onChange={(e) => setInstDesc(e.target.value)}
                          placeholder="Resumo técnico da instalação..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                        />

                        <input
                          type="text"
                          maxLength={600}
                          value={instTestimonial}
                          onChange={(e) => setInstTestimonial(e.target.value)}
                          placeholder="Depoimento do cliente (opcional)"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                        />

                        <button
                          type="submit"
                          disabled={busy}
                          className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] disabled:opacity-60 rounded-xl transition-colors"
                        >
                          {busy ? 'Salvando na nuvem...' : 'Publicar Instalação'}
                        </button>
                      </form>

                      <div className="space-y-3">
                        <h4 className="text-xs font-semibold text-slate-500">
                          Instalações Salvas na Nuvem ({cloudInstallations.length})
                        </h4>
                        {cloudInstallations.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            As 4 obras de destaque padrão já estão visíveis. Novas obras
                            que você publicar aparecerão aqui em cima.
                          </p>
                        ) : (
                          cloudInstallations.map((inst) => (
                            <div
                              key={inst.id}
                              className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs text-slate-500">
                                  {inst.category} · {inst.powerKwp} kWp ·{' '}
                                  {inst.isPublished ? 'Publicado' : 'Oculto'}
                                </p>
                                <p className="text-sm font-bold text-slate-900 truncate">
                                  {inst.title}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleInstallationPublished(inst.id, !inst.isPublished)
                                  }
                                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                                >
                                  {inst.isPublished ? (
                                    <EyeOff className="w-4 h-4" />
                                  ) : (
                                    <Eye className="w-4 h-4" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteInstallation(inst.id)}
                                  className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: VIDEOS */}
                  {activeTab === 'videos' && (
                    <div className="space-y-6">
                      <form
                        onSubmit={handleVideoSubmit}
                        className="space-y-3.5 pb-6 border-b border-slate-200"
                      >
                        <h3 className="text-base font-bold text-slate-900">
                          Publicar Novo Vídeo (YouTube)
                        </h3>

                        <input
                          type="text"
                          required
                          maxLength={140}
                          value={vidTitle}
                          onChange={(e) => setVidTitle(e.target.value)}
                          placeholder="Título do vídeo"
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                        />

                        <select
                          value={vidCategory}
                          onChange={(e) =>
                            setVidCategory(
                              e.target.value as 'Residencial' | 'Comercial' | 'Educativo'
                            )
                          }
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0B228F]"
                        >
                          <option value="Educativo">Educativo</option>
                          <option value="Residencial">Residencial</option>
                          <option value="Comercial">Comercial</option>
                        </select>

                        <input
                          type="url"
                          required
                          maxLength={300}
                          value={vidUrl}
                          onChange={(e) => setVidUrl(e.target.value)}
                          placeholder="Link do YouTube (ex: https://youtu.be/...)"
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                        />

                        <textarea
                          rows={3}
                          required
                          maxLength={1000}
                          value={vidDesc}
                          onChange={(e) => setVidDesc(e.target.value)}
                          placeholder="O que o cliente vai aprender neste vídeo?"
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                        />

                        <button
                          type="submit"
                          disabled={busy}
                          className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] disabled:opacity-60 rounded-xl transition-colors"
                        >
                          {busy ? 'Publicando vídeo...' : 'Publicar Vídeo'}
                        </button>
                      </form>

                      <div className="space-y-3">
                        <h4 className="text-xs font-semibold text-slate-500">
                          Vídeos Publicados na Nuvem ({cloudVideos.length})
                        </h4>
                        {cloudVideos.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            Os 4 vídeos interativos nativos já estão ativos. Novos vídeos
                            do YouTube aparecerão aqui.
                          </p>
                        ) : (
                          cloudVideos.map((vid) => (
                            <div
                              key={vid.id}
                              className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs text-slate-500">
                                  {vid.category} · {vid.publishedDate}
                                </p>
                                <p className="text-sm font-bold text-slate-900 truncate">
                                  {vid.title}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => deleteVideo(vid.id)}
                                className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
