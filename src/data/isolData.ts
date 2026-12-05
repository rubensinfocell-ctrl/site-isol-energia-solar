import heroDroneSolarImg from '../assets/images/hero_drone_solar_panels_1795702700949.jpg';
import heroIndustrialSolarImg from '../assets/images/hero_industrial_solar_ceara_1795702700919.jpg';
import heroSolarResidenceImg from '../assets/images/hero_solar_residence_1795631386314.jpg';
import installResidentialImg from '../assets/images/install_residential_iguatu_1795631386625.jpg';
import installCommercialImg from '../assets/images/install_commercial_center_1795631386204.jpg';
import installRuralImg from '../assets/images/install_rural_solar_1795631387825.jpg';

export type InstallationCategory =
  | 'Residencial'
  | 'Comercial'
  | 'Industrial'
  | 'Rural';

export interface InstallationPost {
  id: string;
  title: string;
  clientName: string;
  location: string;
  category: InstallationCategory;
  powerKwp: number;
  monthlyKwh: number;
  monthlySavingsBrl: number;
  panelsCount: number;
  roofType: string;
  completedDate: string;
  description: string;
  testimonial?: string;
  imageUrl: string;
  isCustom?: boolean;
}

export interface SolarVideoPost {
  id: string;
  title: string;
  subtitle: string;
  category: 'Residencial' | 'Comercial' | 'Educativo';
  durationLabel: string;
  publishedDate: string;
  type: 'interactive' | 'youtube' | 'video';
  scenarioMode?: 'residencial' | 'comercial' | 'fatura';
  startHour?: number;
  weather?: 'sunny' | 'cloudy' | 'night';
  videoUrl?: string;
  description: string;
  isCustom?: boolean;
}

export interface FaqItem {
  id: string;
  category: 'Economia e Lei' | 'Instalação' | 'Funcionamento' | 'Manutenção';
  question: string;
  answer: string;
}

export const ISOL_CONTACT = {
  brandName: 'iSol Energia Solar',
  logoUrl: '/assets/aistudio/logomarca_isol_c210faf6.jpg',
  whatsappNumberRaw: '5588988460203',
  whatsappDisplay: '(88) 9.8846-0203',
  storePhoneRaw: '+5588992417222',
  storePhoneDisplay: '(88) 9.9241-7222',
  addressLine1: 'Rua Virgílio Correia, nº 42 — Loja G — Magno Center',
  addressLine2: 'Bairro: Centro, Iguatu - Ceará · CEP 63.500-035',
  fullAddress:
    'Rua Virgílio Correia, nº 42 - Loja G - Magno Center, Bairro: Centro, Iguatu - Ceará, CEP 63.500-035',
  googleMapsUrl: 'https://maps.app.goo.gl/Asaq5Xz71KtecbUh8',
  hours: 'Segunda a Sexta: 08h às 18h · Sábado: 08h às 12h',
};

export const HERO_IMAGE_URL = heroSolarResidenceImg;

export interface HeroMotionScene {
  id: string;
  label: string;
  caption: string;
  imageUrl: string;
  alt: string;
  motionClass: string;
}

export const HERO_MOTION_SCENES: HeroMotionScene[] = [
  {
    id: 'scene-solar-aerial',
    label: 'Engenharia Solar',
    caption: 'Módulos monocristalinos de alta performance captando o sol do Ceará',
    imageUrl: heroDroneSolarImg,
    alt: 'Vista aérea em movimento de painéis solares monocristalinos ao pôr do sol',
    motionClass: 'animate-hero-kb-1',
  },
  {
    id: 'scene-residential',
    label: 'Residencial',
    caption: 'Conforto em casa com redução de até 90% na fatura da Enel Ceará',
    imageUrl: heroSolarResidenceImg,
    alt: 'Residência moderna equipada com sistema fotovoltaico iSol Energia Solar',
    motionClass: 'animate-hero-kb-2',
  },
  {
    id: 'scene-industrial',
    label: 'Comercial e Industrial',
    caption: 'Usinas de grande porte com retorno médio entre 1,5 e 3 anos',
    imageUrl: heroIndustrialSolarImg,
    alt: 'Vista aérea de grande usina solar fotovoltaica em telhado comercial e industrial',
    motionClass: 'animate-hero-kb-3',
  },
  {
    id: 'scene-rural',
    label: 'Agronegócio e Solo',
    caption: 'Usinas em solo galvanizado para irrigação e propriedades rurais',
    imageUrl: installRuralImg,
    alt: 'Usina solar de solo instalada em propriedade rural no Centro-Sul do Ceará',
    motionClass: 'animate-hero-kb-4',
  },
];

export const PRESET_INSTALL_IMAGES = [
  {
    label: 'Telhado Cerâmico Residencial',
    url: installResidentialImg,
  },
  {
    label: 'Galpão e Telhado Comercial',
    url: installCommercialImg,
  },
  {
    label: 'Usina de Solo Rural',
    url: installRuralImg,
  },
  {
    label: 'Residência Moderna Alto Padrão',
    url: heroSolarResidenceImg,
  },
];

export const INITIAL_INSTALLATIONS: InstallationPost[] = [
  {
    id: 'inst-1',
    title: 'Residência Família Alencar — Bairro Cocobó',
    clientName: 'Carlos Henrique Alencar',
    location: 'Cocobó, Iguatu - CE',
    category: 'Residencial',
    powerKwp: 8.8,
    monthlyKwh: 1120,
    monthlySavingsBrl: 1090,
    panelsCount: 16,
    roofType: 'Telha Cerâmica',
    completedDate: 'Outubro 2026',
    description:
      'Projeto residencial completo com 16 módulos monocristalinos de 550W e inversor com monitoramento em tempo real via aplicativo. Instalado em 2 dias com homologação concluída junto à Enel Ceará.',
    testimonial:
      'Nossa conta caiu de R$ 1.180 para a taxa mínima logo no primeiro mês completo. Equipe pontual e acabamento impecável no telhado.',
    imageUrl: installResidentialImg,
  },
  {
    id: 'inst-2',
    title: 'Centro Comercial e Distribuidora — Avenida Perimetral',
    clientName: 'Distribuidora Vale do Jaguaribe',
    location: 'Centro, Iguatu - CE',
    category: 'Comercial',
    powerKwp: 44.0,
    monthlyKwh: 5650,
    monthlySavingsBrl: 5480,
    panelsCount: 80,
    roofType: 'Telhado Metálico',
    completedDate: 'Setembro 2026',
    description:
      'Sistema comercial de alta performance para suprir câmaras frias, iluminação LED e ar-condicionado durante todo o expediente comercial. Retorno do investimento projetado em 2 anos e 9 meses.',
    testimonial:
      'O gasto com energia era nosso segundo maior custo fixo. Hoje operamos toda a refrigeração com tranquilidade e previsibilidade.',
    imageUrl: installCommercialImg,
  },
  {
    id: 'inst-3',
    title: 'Microusina de Solo — Sítio Barra do Truçu',
    clientName: 'Agropecuária Lima & Filhos',
    location: 'Zona Rural, Iguatu - CE',
    category: 'Rural',
    powerKwp: 22.0,
    monthlyKwh: 2890,
    monthlySavingsBrl: 2650,
    panelsCount: 40,
    roofType: 'Estrutura de Solo Galvanizada',
    completedDate: 'Agosto 2026',
    description:
      'Usina fotovoltaica em solo com estrutura em aço galvanizado a fogo, projetada para alimentar bombas de irrigação e casa sede com compartilhamento de créditos entre unidades consumidoras.',
    testimonial:
      'Conseguimos ampliar as horas de irrigação sem medo da fatura no fim do mês. O suporte da loja no Magno Center fez toda a diferença.',
    imageUrl: installRuralImg,
  },
  {
    id: 'inst-4',
    title: 'Residência Contemporânea — Bairro Bugi',
    clientName: 'Dra. Marina Sobreira',
    location: 'Bugi, Iguatu - CE',
    category: 'Residencial',
    powerKwp: 12.1,
    monthlyKwh: 1540,
    monthlySavingsBrl: 1490,
    panelsCount: 22,
    roofType: 'Telha Termoacústica',
    completedDate: 'Julho 2026',
    description:
      'Integração arquitetônica limpa em telhado embutido, dimensionada para 4 aparelhos de ar-condicionado inverter, bomba da piscina e futura estação de carregamento para carro elétrico.',
    testimonial:
      'Visual super discreto, não alterou em nada a fachada da casa e o aplicativo mostra cada quilowatt gerado pelo sol de Iguatu.',
    imageUrl: heroSolarResidenceImg,
  },
];

export const INITIAL_VIDEOS: SolarVideoPost[] = [
  {
    id: 'vid-isol-cc-ca-enel',
    title: 'Como o Sol Ilumina Sua Casa e Gera Créditos na Enel',
    subtitle: 'Vídeo explicativo oficial iSol Energia Solar',
    category: 'Residencial',
    durationLabel: 'Vídeo · 0:28',
    publishedDate: 'Dezembro 2026',
    type: 'video',
    videoUrl: '/assets/aistudio/video_web_62c20227.mp4',
    description:
      'Veja em 28 segundos como os painéis geram Corrente Contínua (CC), o inversor transforma em Corrente Alternada (CA) para sua casa e o excesso vira créditos (código 103) no medidor Enel para usar à noite (código 03).',
  },
  {
    id: 'vid-1',
    title: 'Ciclo Completo em uma Residência (Dia e Noite)',
    subtitle: 'Simulação interativa passo a passo',
    category: 'Residencial',
    durationLabel: 'Interativo · 06h às 22h',
    publishedDate: 'Novembro 2026',
    type: 'interactive',
    scenarioMode: 'residencial',
    startHour: 11.5,
    weather: 'sunny',
    description:
      'Veja como os módulos captam o sol intenso do Ceará durante o dia, abastecem ar-condicionado e geladeira e enviam o excedente em forma de créditos para uso à noite.',
  },
  {
    id: 'vid-2',
    title: 'Alta Demanda Diurna em Comércios e Lojas',
    subtitle: 'Simulação interativa comercial',
    category: 'Comercial',
    durationLabel: 'Interativo · Pico Solar',
    publishedDate: 'Novembro 2026',
    type: 'interactive',
    scenarioMode: 'comercial',
    startHour: 13,
    weather: 'sunny',
    description:
      'Entenda por que comércios têm o retorno mais rápido: o horário de maior consumo (refrigeração, iluminação e climatização) coincide exatamente com o pico de geração solar.',
  },
  {
    id: 'vid-3',
    title: 'O que acontece em Dias Nublados e à Noite?',
    subtitle: 'Compensação de créditos na rede Enel',
    category: 'Educativo',
    durationLabel: 'Interativo · Modo Noturno',
    publishedDate: 'Outubro 2026',
    type: 'interactive',
    scenarioMode: 'residencial',
    startHour: 20,
    weather: 'night',
    description:
      'À noite ou em dias de chuva, seu imóvel nunca fica sem energia: o medidor bidirecional puxa automaticamente os créditos acumulados durante os dias ensolarados.',
  },
  {
    id: 'vid-4',
    title: 'Como Conferir sua Conta de Energia da Enel Ceará',
    subtitle: 'Vídeo interativo linha por linha da fatura',
    category: 'Educativo',
    durationLabel: 'Interativo · 5 etapas',
    publishedDate: 'Novembro 2026',
    type: 'interactive',
    scenarioMode: 'fatura',
    description:
      'Aprenda a ler os códigos 03 e 103 do medidor bidirecional, conferir o desconto da Energia Compensada, entender taxa mínima/Fio B e acompanhar seu saldo de créditos de 60 meses.',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Economia e Lei',
    question: 'A conta de luz realmente zera ou existe um valor mínimo?',
    answer:
      'Na energia solar conectada à rede (On-Grid), você pode reduzir até 90% do valor da sua fatura. Você continua pagando apenas a taxa mínima de disponibilidade da distribuidora (custo de disponibilidade conforme padrão monofásico, bifásico ou trifásico), a iluminação pública do município e a pequena parcela referente ao uso do fio prevista na Lei 14.300.',
  },
  {
    id: 'faq-2',
    category: 'Funcionamento',
    question: 'Como funciona a energia solar à noite ou em dias nublados?',
    answer:
      'Durante o dia, os módulos geram mais energia do que o imóvel consome no momento. Esse excedente é injetado automaticamente na rede da Enel e se transforma em créditos de energia (válidos por até 60 meses). À noite ou em dias nublados, você utiliza esses créditos automaticamente, sem interrupção e sem precisar de baterias.',
  },
  {
    id: 'faq-3',
    category: 'Economia e Lei',
    question: 'A Lei 14.300 (taxação do sol) fez a energia solar deixar de valer a pena?',
    answer:
      'De forma alguma. No Ceará, temos um dos maiores índices de irradiação solar do Brasil (acima de 5,6 kWh/m² por dia). Mesmo com a regra gradual do Fio B prevista na Lei 14.300, o retorno médio do investimento em Iguatu e região fica entre 1,5 e 3 anos, para um sistema que gera energia limpa por mais de 25 anos.',
  },
  {
    id: 'faq-4',
    category: 'Instalação',
    question: 'Quanto tempo leva desde o pedido até o sistema começar a economizar?',
    answer:
      'A instalação física em residências geralmente leva de 1 a 3 dias úteis, sem quebra-quebra. Todo o processo de projeto elétrico, aprovação técnica na Enel Ceará e troca do medidor para o modelo bidirecional é conduzido pela equipe da iSol e costuma ser concluído entre 25 e 45 dias.',
  },
  {
    id: 'faq-5',
    category: 'Funcionamento',
    question: 'Posso usar os créditos de uma usina em outro imóvel ou endereço?',
    answer:
      'Sim. Pelo autoconsumo remoto, você pode gerar energia em um imóvel (como um comércio, sítio ou residência maior) e abater a conta de outros imóveis que estejam sob a mesma titularidade (mesmo CPF ou CNPJ) dentro da área de concessão da Enel Ceará.',
  },
  {
    id: 'faq-6',
    category: 'Manutenção',
    question: 'Qual é a manutenção necessária e a durabilidade dos equipamentos?',
    answer:
      'A manutenção é mínima: recomenda-se apenas uma limpeza simples com água nos módulos a cada 6 meses (especialmente no período seco em Iguatu, para remover poeira) e checagem periódica pelo aplicativo. Os painéis possuem garantia de performance de 25 anos (mantendo acima de 80% da eficiência) e inversores têm garantia de 5 a 10 anos.',
  },
  {
    id: 'faq-7',
    category: 'Instalação',
    question: 'O meu telhado suporta o peso das placas solares?',
    answer:
      'Cada placa pesa cerca de 25 a 28 kg distribuídos em mais de 2 m², resultando em aproximadamente 13 kg/m² — bem abaixo da capacidade de telhados cerâmicos, metálicos ou de fibrocimento bem estruturados. Antes da instalação, realizamos vistoria técnica presencial em Iguatu e região para garantir total segurança estrutural e vedação contra goteiras.',
  },
  {
    id: 'faq-8',
    category: 'Economia e Lei',
    question: 'É possível financiar o sistema solar com parcela menor que a conta de luz?',
    answer:
      'Sim. Trabalhamos com as principais linhas de financiamento solar bancárias (com prazos de até 72 ou 84 meses e carência inicial). Em muitos casos, você troca o gasto mensal com a conta de energia pela parcela do seu próprio gerador — e depois de quitado, a economia fica 100% no seu bolso por décadas.',
  },
];

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${ISOL_CONTACT.whatsappNumberRaw}?text=${encodeURIComponent(
    message
  )}`;
}
