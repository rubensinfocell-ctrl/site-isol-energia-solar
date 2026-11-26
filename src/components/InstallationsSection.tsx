import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { Plus, X, Upload, Trash2, Sun, ArrowUpRight, MessageCircle } from 'lucide-react';
import {
  INITIAL_INSTALLATIONS,
  InstallationCategory,
  InstallationPost,
  PRESET_INSTALL_IMAGES,
  buildWhatsAppUrl,
} from '../data/isolData';
import { useFirebase } from '../context/FirebaseContext';
import { compressImageToDataUrl } from '../firebase';

const CATEGORIES: Array<'Todas' | InstallationCategory> = [
  'Todas',
  'Residencial',
  'Comercial',
  'Industrial',
  'Rural',
];

function InstallPhoto({
  src,
  alt,
  title,
  className = 'w-full h-full object-cover',
}: {
  src: string;
  alt: string;
  title: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#07144D] to-[#1E3A8A] text-white p-6 text-center">
        <Sun className="w-10 h-10 text-[#F5911E] mb-2" />
        <p className="text-sm font-semibold">{title}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function InstallationsSection() {
  const {
    isAdmin,
    cloudInstallations,
    createInstallation,
    deleteInstallation,
  } = useFirebase();

  const installations = useMemo<Array<InstallationPost & { isPublished?: boolean }>>(
    () => [...cloudInstallations, ...INITIAL_INSTALLATIONS],
    [cloudInstallations]
  );

  const [filter, setFilter] = useState<'Todas' | InstallationCategory>('Todas');
  const [selectedPost, setSelectedPost] = useState<InstallationPost | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form states for posting a new client installation
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('Iguatu - CE');
  const [category, setCategory] = useState<InstallationCategory>('Residencial');
  const [powerKwp, setPowerKwp] = useState('6.6');
  const [monthlyKwh, setMonthlyKwh] = useState('840');
  const [monthlySavingsBrl, setMonthlySavingsBrl] = useState('820');
  const [panelsCount, setPanelsCount] = useState('12');
  const [roofType, setRoofType] = useState('Telha Cerâmica');
  const [description, setDescription] = useState('');
  const [testimonial, setTestimonial] = useState('');
  const [imageUrl, setImageUrl] = useState(PRESET_INSTALL_IMAGES[0].url);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const filteredPosts = useMemo(() => {
    if (filter === 'Todas') return installations;
    return installations.filter((item) => item.category === filter);
  }, [installations, filter]);

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormError('A imagem deve ter no máximo 10 MB.');
      return;
    }
    setFormError('');
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
      setUploadedFileName(file.name);
    } catch {
      setFormError('Não foi possível processar a imagem selecionada.');
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handlePublishInstallation(e: FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setFormError('');

    const parsedPower = parseFloat(powerKwp.replace(',', '.'));
    const parsedKwh = parseInt(monthlyKwh, 10);
    const parsedSavings = parseInt(monthlySavingsBrl, 10);
    const parsedPanels = parseInt(panelsCount, 10);

    if (!title.trim() || !location.trim() || !description.trim()) {
      setFormError('Preencha o título da obra, a localização e a descrição técnica.');
      return;
    }

    if (
      Number.isNaN(parsedPower) ||
      parsedPower <= 0 ||
      Number.isNaN(parsedKwh) ||
      parsedKwh <= 0
    ) {
      setFormError('Informe valores numéricos válidos para potência (kWp) e geração mensal.');
      return;
    }

    const monthYear = new Date().toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric',
    });
    const formattedDate = monthYear.charAt(0).toUpperCase() + monthYear.slice(1);

    setSubmitting(true);
    try {
      await createInstallation({
        title: title.trim(),
        clientName: clientName.trim() || 'Cliente iSol',
        location: location.trim(),
        category,
        powerKwp: parsedPower,
        monthlyKwh: parsedKwh,
        monthlySavingsBrl: Number.isNaN(parsedSavings)
          ? Math.round(parsedKwh * 0.96)
          : parsedSavings,
        panelsCount: Number.isNaN(parsedPanels)
          ? Math.max(4, Math.round((parsedPower * 1000) / 550))
          : parsedPanels,
        roofType: roofType.trim() || 'Telha Cerâmica',
        completedDate: formattedDate,
        description: description.trim(),
        testimonial: testimonial.trim() || undefined,
        imageUrl: imageUrl || PRESET_INSTALL_IMAGES[0].url,
      });

      setFilter('Todas');
      setTitle('');
      setClientName('');
      setLocation('Iguatu - CE');
      setDescription('');
      setTestimonial('');
      setUploadedFileName('');
      setImageUrl(PRESET_INSTALL_IMAGES[0].url);
      setShowCreateModal(false);
    } catch {
      setFormError('Não foi possível salvar a instalação na nuvem. Verifique seu login de administrador.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteInstallation(id: string) {
    if (!isAdmin) return;
    try {
      await deleteInstallation(id);
      if (selectedPost?.id === id) setSelectedPost(null);
    } catch {
      // handled in FirebaseContext
    }
  }

  return (
    <section id="instalacoes" className="py-16 lg:py-24 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#0B228F] mb-2">
              Portfólio de Obras Entregues
            </p>
            <h2
              className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              Instalações reais de clientes em Iguatu e região
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Cada projeto é dimensionado sob medida para a fatura e o telhado do cliente,
              com acabamento limpo e geração comprovada mês a mês.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Functional Filter Controls */}
            <div
              role="group"
              aria-label="Filtrar instalações por tipo"
              className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-xl"
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    filter === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Publicar Instalação
              </button>
            )}
          </div>
        </div>

        {/* Installations Grid */}
        {filteredPosts.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
            <p className="text-base font-semibold text-slate-900">
              Nenhuma instalação encontrada nesta categoria.
            </p>
            <button
              type="button"
              onClick={() => setFilter('Todas')}
              className="mt-4 px-4 py-2 text-sm font-semibold text-[#0B228F] hover:underline"
            >
              Ver todas as instalações
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {filteredPosts.map((post, idx) => (
              <article
                key={post.id}
                className={`group bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between transition-colors hover:border-slate-300 ${
                  idx === 0 && filteredPosts.length >= 3 ? 'md:col-span-2 lg:grid lg:grid-cols-12' : ''
                }`}
              >
                <div
                  className={`relative overflow-hidden bg-slate-900 ${
                    idx === 0 && filteredPosts.length >= 3
                      ? 'aspect-[16/10] lg:aspect-auto lg:col-span-7 lg:h-full'
                      : 'aspect-[4/3]'
                  }`}
                >
                  <InstallPhoto
                    src={post.imageUrl}
                    alt={`${post.title} — ${post.location}`}
                    title={post.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                <div
                  className={`p-6 flex flex-col justify-between ${
                    idx === 0 && filteredPosts.length >= 3 ? 'lg:col-span-5 lg:p-8' : ''
                  }`}
                >
                  <div>
                    {/* Zero-pill unboxed metadata */}
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
                      <span>
                        {post.category} · {post.location} · {post.completedDate}
                        {isAdmin && post.isPublished === false && (
                          <span className="ml-2 text-amber-700 font-semibold">
                            · Oculto
                          </span>
                        )}
                      </span>
                      {isAdmin && post.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteInstallation(post.id)}
                          aria-label={`Excluir publicação ${post.title}`}
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-xl font-bold text-slate-900 leading-snug">
                      {post.title}
                    </h3>

                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                      {post.description}
                    </p>

                    {post.testimonial && (
                      <blockquote className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-700 italic leading-relaxed">
                        “{post.testimonial}”
                        <footer className="mt-1 not-italic text-xs font-medium text-slate-500">
                          — {post.clientName}, {post.location}
                        </footer>
                      </blockquote>
                    )}
                  </div>

                  {/* Quantitative Metrics Row */}
                  <div className="mt-6 pt-5 border-t border-slate-200">
                    <div className="grid grid-cols-3 gap-3 mb-5">
                      <div>
                        <p className="text-xs text-slate-500">Potência</p>
                        <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                          {post.powerKwp.toFixed(1).replace('.', ',')} kWp
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Geração</p>
                        <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                          {post.monthlyKwh.toLocaleString('pt-BR')} kWh
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Economia/mês</p>
                        <p className="font-mono text-base font-semibold text-[#0B228F] tabular-nums">
                          R$ {post.monthlySavingsBrl.toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedPost(post)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B228F] hover:text-[#081A6E] transition-colors"
                    >
                      Ver ficha técnica completa
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Installation Detail Modal */}
      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="relative aspect-[16/9] bg-slate-900">
              <InstallPhoto
                src={selectedPost.imageUrl}
                alt={selectedPost.title}
                title={selectedPost.title}
              />
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="Fechar detalhes da instalação"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-slate-950/70 text-white flex items-center justify-center hover:bg-slate-950 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <p className="text-xs font-medium text-slate-500">
                {selectedPost.category} · {selectedPost.location} · {selectedPost.completedDate}
              </p>
              <h3 id="install-detail-title" className="mt-2 text-2xl font-bold text-slate-900">
                {selectedPost.title}
              </h3>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                {selectedPost.description}
              </p>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">Potência Total</p>
                  <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {selectedPost.powerKwp.toFixed(1).replace('.', ',')} kWp
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Módulos</p>
                  <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {selectedPost.panelsCount} placas
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Geração Média</p>
                  <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {selectedPost.monthlyKwh.toLocaleString('pt-BR')} kWh/mês
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Telhado</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {selectedPost.roofType}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">Economia mensal estimada</p>
                  <p className="font-mono text-2xl font-bold text-[#0B228F] tabular-nums">
                    R$ {selectedPost.monthlySavingsBrl.toLocaleString('pt-BR')}/mês
                  </p>
                </div>

                <a
                  href={buildWhatsAppUrl(
                    `Olá, iSol Energia Solar! Vi a instalação "${selectedPost.title}" (${selectedPost.powerKwp} kWp) no site e gostaria de um orçamento parecido para o meu imóvel.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Quero um projeto parecido no WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Publish New Client Installation Modal */}
      {isAdmin && showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <h3 id="create-install-title" className="text-xl font-bold text-slate-900">
                  Publicar Nova Instalação de Cliente
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Adicione fotos e dados técnicos da obra para exibir no portfólio da iSol.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Fechar formulário"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePublishInstallation} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="inst-title"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Título da Obra
                  </label>
                  <input
                    id="inst-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Residência Família Oliveira — Bairro Veneza"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="inst-client"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Nome do Cliente / Empresa
                  </label>
                  <input
                    id="inst-client"
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: João Paulo Oliveira"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="inst-location"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Bairro e Cidade
                  </label>
                  <input
                    id="inst-location"
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ex: Centro, Iguatu - CE"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="inst-category"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Tipo de Projeto
                  </label>
                  <select
                    id="inst-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as InstallationCategory)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0B228F]"
                  >
                    <option value="Residencial">Residencial</option>
                    <option value="Comercial">Comercial</option>
                    <option value="Industrial">Industrial</option>
                    <option value="Rural">Rural</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="inst-roof"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Tipo de Telhado / Estrutura
                  </label>
                  <input
                    id="inst-roof"
                    type="text"
                    value={roofType}
                    onChange={(e) => setRoofType(e.target.value)}
                    placeholder="Ex: Telha Cerâmica"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label
                    htmlFor="inst-power"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Potência (kWp)
                  </label>
                  <input
                    id="inst-power"
                    type="text"
                    required
                    value={powerKwp}
                    onChange={(e) => setPowerKwp(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:border-[#0B228F]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inst-panels"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Qtd. Placas
                  </label>
                  <input
                    id="inst-panels"
                    type="number"
                    min={1}
                    value={panelsCount}
                    onChange={(e) => setPanelsCount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:border-[#0B228F]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inst-kwh"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Geração (kWh/mês)
                  </label>
                  <input
                    id="inst-kwh"
                    type="number"
                    min={50}
                    required
                    value={monthlyKwh}
                    onChange={(e) => setMonthlyKwh(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:border-[#0B228F]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inst-savings"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Economia (R$/mês)
                  </label>
                  <input
                    id="inst-savings"
                    type="number"
                    min={50}
                    value={monthlySavingsBrl}
                    onChange={(e) => setMonthlySavingsBrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:border-[#0B228F]"
                  />
                </div>
              </div>

              {/* Photo Upload or Preset Selection */}
              <div>
                <span className="block text-sm font-semibold text-slate-700 mb-2">
                  Foto da Instalação
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-700 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-[#0B228F]" />
                    {uploadingPhoto ? 'Otimizando foto...' : 'Enviar foto do dispositivo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      disabled={uploadingPhoto}
                      className="sr-only"
                    />
                  </label>
                  {uploadedFileName && (
                    <span className="text-xs font-medium text-emerald-700">
                      Foto otimizada: {uploadedFileName}
                    </span>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-4 gap-2">
                  {PRESET_INSTALL_IMAGES.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setImageUrl(preset.url);
                        setUploadedFileName('');
                      }}
                      className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors ${
                        imageUrl === preset.url
                          ? 'border-[#0B228F]'
                          : 'border-transparent hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="inst-desc"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Descrição do Projeto
                </label>
                <textarea
                  id="inst-desc"
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalhes da instalação, prazo de execução e benefícios para o cliente..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                />
              </div>

              <div>
                <label
                  htmlFor="inst-testimonial"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Depoimento do Cliente (opcional)
                </label>
                <input
                  id="inst-testimonial"
                  type="text"
                  value={testimonial}
                  onChange={(e) => setTestimonial(e.target.value)}
                  placeholder="Ex: Conta reduzida logo no primeiro mês..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B228F]"
                />
              </div>

              {formError && (
                <p className="text-sm font-medium text-rose-600">{formError}</p>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingPhoto}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B228F] hover:bg-[#081A6E] disabled:opacity-60 rounded-lg"
                >
                  {submitting ? 'Publicando...' : 'Publicar no Portfólio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
