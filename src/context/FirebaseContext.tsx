import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  generateSafeDocId,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  InstallationCategory,
  InstallationPost,
  SolarVideoPost,
} from '../data/isolData';
import {
  detectDeviceCategory,
  detectReferrerSource,
  detectVisitorRegion,
  getFortalezaDateKeys,
  isLikelyAutomatedBot,
  SiteVisitRecord,
  VisitDevice,
  VisitReferrer,
} from '../utils/siteAnalytics';

export type NoticeCategory = 'Aviso' | 'Promoção' | 'Financiamento' | 'Enel Ceará';

export interface NoticePost {
  id: string;
  title: string;
  content: string;
  category: NoticeCategory;
  active: boolean;
  ctaLabel?: string;
  ctaWhatsAppText?: string;
  createdAtMs: number;
}

export interface CreateInstallationInput {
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
}

export interface CreateVideoInput {
  title: string;
  subtitle: string;
  category: 'Residencial' | 'Comercial' | 'Educativo';
  durationLabel: string;
  publishedDate: string;
  type: 'interactive' | 'youtube';
  scenarioMode?: 'residencial' | 'comercial' | 'fatura';
  videoUrl?: string;
  description: string;
}

export interface CreateNoticeInput {
  title: string;
  content: string;
  category: NoticeCategory;
  active: boolean;
  ctaLabel?: string;
  ctaWhatsAppText?: string;
}

interface CloudInstallation extends InstallationPost {
  isPublished: boolean;
  createdAtMs: number;
}

interface CloudVideo extends SolarVideoPost {
  isPublished: boolean;
  createdAtMs: number;
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isBootstrapAdmin: boolean;
  authError: string;
  adminDrawerOpen: boolean;
  setAdminDrawerOpen: (open: boolean) => void;
  signInAsAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  cloudInstallations: CloudInstallation[];
  cloudVideos: CloudVideo[];
  notices: NoticePost[];
  siteVisits: SiteVisitRecord[];
  visitsLoading: boolean;
  visitsError: string;
  refreshSiteVisits: () => Promise<void>;
  createInstallation: (input: CreateInstallationInput) => Promise<void>;
  toggleInstallationPublished: (id: string, isPublished: boolean) => Promise<void>;
  deleteInstallation: (id: string) => Promise<void>;
  createVideo: (input: CreateVideoInput) => Promise<string>;
  deleteVideo: (id: string) => Promise<void>;
  createNotice: (input: CreateNoticeInput) => Promise<void>;
  toggleNoticeActive: (id: string, active: boolean) => Promise<void>;
  deleteNotice: (id: string) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function tsToMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'seconds' in val) {
    const sec = (val as { seconds: number }).seconds;
    return sec * 1000;
  }
  return Date.now();
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDbAdmin, setIsDbAdmin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [adminDrawerOpen, setAdminDrawerOpen] = useState(false);

  const [cloudInstallations, setCloudInstallations] = useState<CloudInstallation[]>([]);
  const [cloudVideos, setCloudVideos] = useState<CloudVideo[]>([]);
  const [notices, setNotices] = useState<NoticePost[]>([]);
  const [siteVisits, setSiteVisits] = useState<SiteVisitRecord[]>([]);
  const [visitsLoading, setVisitsLoading] = useState(false);
  const [visitsError, setVisitsError] = useState('');

  const isBootstrapAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
  );

  const isAdmin = isBootstrapAdmin || isDbAdmin;

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setIsDbAdmin(false);
      if (
        nextUser &&
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
      ) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
          setIsDbAdmin(adminSnap.exists());
        } catch {
          setIsDbAdmin(false);
        }
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Log 1 privacy-safe visit per browser session (no PII)
  useEffect(() => {
    const SESSION_KEY = 'isol_visit_logged_v1';
    if (typeof window === 'undefined' || isLikelyAutomatedBot()) return;
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return;
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // sessionStorage may be disabled in strict privacy modes
    }

    let cancelled = false;
    async function logSessionVisit() {
      try {
        const geo = await detectVisitorRegion();
        if (cancelled) return;
        const { dateKey, monthKey } = getFortalezaDateKeys(new Date());
        const id = generateSafeDocId('visit');
        const safePath = (window.location.pathname || '/').slice(0, 120) || '/';
        await setDoc(doc(db, 'siteVisits', id), {
          dateKey,
          monthKey,
          city: geo.city.slice(0, 80) || 'Brasil',
          region: geo.region.slice(0, 80) || 'Brasil',
          country: geo.country.slice(0, 60) || 'BR',
          regionLabel: geo.regionLabel.slice(0, 120) || 'Brasil',
          device: detectDeviceCategory(),
          referrer: detectReferrerSource(),
          path: safePath,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Visit tracking skipped:', err);
      }
    }

    logSessionVisit();
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshSiteVisits = useCallback(async () => {
    if (!auth.currentUser || !isBootstrapAdmin) return;
    setVisitsLoading(true);
    setVisitsError('');
    try {
      const snap = await getDocs(
        query(collection(db, 'siteVisits'), orderBy('createdAt', 'desc'), limit(2000))
      );
      const rows: SiteVisitRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          dateKey: String(data.dateKey ?? ''),
          monthKey: String(data.monthKey ?? ''),
          city: String(data.city ?? ''),
          region: String(data.region ?? ''),
          country: String(data.country ?? 'BR'),
          regionLabel: String(data.regionLabel ?? 'Região não identificada'),
          device: (data.device as VisitDevice) ?? 'desktop',
          referrer: (data.referrer as VisitReferrer) ?? 'Direto',
          path: String(data.path ?? '/'),
          createdAtMs: tsToMillis(data.createdAt),
        };
      });
      setSiteVisits(rows);
    } catch (error) {
      setVisitsError('Não foi possível carregar os dados de acessos no momento.');
      handleFirestoreError(error, OperationType.LIST, 'siteVisits');
    } finally {
      setVisitsLoading(false);
    }
  }, [isBootstrapAdmin]);

  // Real-time listeners for installations, videos, and notices
  useEffect(() => {
    if (!authReady) return;

    const instQuery = isBootstrapAdmin
      ? query(collection(db, 'installations'))
      : query(collection(db, 'installations'), where('isPublished', '==', true));

    const unsubInst = onSnapshot(
      instQuery,
      (snap) => {
        const items: CloudInstallation[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            clientName: String(data.clientName ?? ''),
            location: String(data.location ?? ''),
            category: (data.category as InstallationCategory) ?? 'Residencial',
            powerKwp: Number(data.powerKwp ?? 0),
            monthlyKwh: Number(data.monthlyKwh ?? 0),
            monthlySavingsBrl: Number(data.monthlySavingsBrl ?? 0),
            panelsCount: Number(data.panelsCount ?? 0),
            roofType: String(data.roofType ?? ''),
            completedDate: String(data.completedDate ?? ''),
            description: String(data.description ?? ''),
            testimonial: data.testimonial ? String(data.testimonial) : undefined,
            imageUrl: String(data.imageUrl ?? ''),
            isPublished: Boolean(data.isPublished),
            isCustom: true,
            createdAtMs: tsToMillis(data.createdAt),
          };
        });
        items.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudInstallations(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'installations');
      }
    );

    const vidQuery = isBootstrapAdmin
      ? query(collection(db, 'videos'))
      : query(collection(db, 'videos'), where('isPublished', '==', true));

    const unsubVid = onSnapshot(
      vidQuery,
      (snap) => {
        const items: CloudVideo[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            subtitle: String(data.subtitle ?? ''),
            category:
              (data.category as 'Residencial' | 'Comercial' | 'Educativo') ??
              'Educativo',
            durationLabel: String(data.durationLabel ?? 'Vídeo'),
            publishedDate: String(data.publishedDate ?? ''),
            type: (data.type as 'interactive' | 'youtube') ?? 'youtube',
            scenarioMode: data.scenarioMode as
              | 'residencial'
              | 'comercial'
              | 'fatura'
              | undefined,
            videoUrl: data.videoUrl ? String(data.videoUrl) : undefined,
            description: String(data.description ?? ''),
            isPublished: Boolean(data.isPublished),
            isCustom: true,
            createdAtMs: tsToMillis(data.createdAt),
          };
        });
        items.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudVideos(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'videos');
      }
    );

    const noticeQuery = isBootstrapAdmin
      ? query(collection(db, 'notices'))
      : query(collection(db, 'notices'), where('active', '==', true));

    const unsubNotices = onSnapshot(
      noticeQuery,
      (snap) => {
        const items: NoticePost[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            content: String(data.content ?? ''),
            category: (data.category as NoticeCategory) ?? 'Aviso',
            active: Boolean(data.active),
            ctaLabel: data.ctaLabel ? String(data.ctaLabel) : undefined,
            ctaWhatsAppText: data.ctaWhatsAppText
              ? String(data.ctaWhatsAppText)
              : undefined,
            createdAtMs: tsToMillis(data.createdAt),
          };
        });
        items.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setNotices(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notices');
      }
    );

    return () => {
      unsubInst();
      unsubVid();
      unsubNotices();
    };
  }, [authReady, isBootstrapAdmin]);

  async function signInAsAdmin() {
    setAuthError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const signedIn = result.user;
      const isOwner =
        signedIn.emailVerified &&
        signedIn.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

      if (!isOwner) {
        const adminDoc = await getDoc(doc(db, 'admins', signedIn.uid));
        if (!adminDoc.exists()) {
          await signOut(auth);
          setAuthError(
            `A conta ${signedIn.email ?? ''} não tem permissão de administrador. Entre com ${BOOTSTRAP_ADMIN_EMAIL}.`
          );
          return;
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Não foi possível concluir o login com o Google. Tente novamente.');
      }
    }
  }

  async function signOutAdmin() {
    setAuthError('');
    await signOut(auth);
    setAdminDrawerOpen(false);
  }

  async function createInstallation(input: CreateInstallationInput) {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Apenas administradores podem publicar instalações.');
    }
    const id = generateSafeDocId('inst');
    const path = `installations/${id}`;
    const payload: Record<string, unknown> = {
      title: input.title.trim().slice(0, 140),
      clientName: input.clientName.trim().slice(0, 100),
      location: input.location.trim().slice(0, 100),
      category: input.category,
      powerKwp: Math.min(50000, Math.max(0.1, Number(input.powerKwp))),
      monthlyKwh: Math.min(10000000, Math.max(1, Math.round(input.monthlyKwh))),
      monthlySavingsBrl: Math.min(
        10000000,
        Math.max(0, Math.round(input.monthlySavingsBrl))
      ),
      panelsCount: Math.min(100000, Math.max(1, Math.round(input.panelsCount))),
      roofType: input.roofType.trim().slice(0, 80),
      completedDate: input.completedDate.trim().slice(0, 40),
      description: input.description.trim().slice(0, 1200),
      imageUrl: input.imageUrl.slice(0, 300000),
      isPublished: true,
      createdBy: auth.currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.testimonial && input.testimonial.trim()) {
      payload.testimonial = input.testimonial.trim().slice(0, 600);
    }
    try {
      await setDoc(doc(db, 'installations', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async function toggleInstallationPublished(id: string, isPublished: boolean) {
    if (!auth.currentUser || !isAdmin) return;
    const path = `installations/${id}`;
    try {
      await updateDoc(doc(db, 'installations', id), {
        isPublished,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async function deleteInstallation(id: string) {
    if (!auth.currentUser || !isAdmin) return;
    const path = `installations/${id}`;
    try {
      await deleteDoc(doc(db, 'installations', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  async function createVideo(input: CreateVideoInput): Promise<string> {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Apenas administradores podem publicar vídeos.');
    }
    const id = generateSafeDocId('vid');
    const path = `videos/${id}`;
    const payload: Record<string, unknown> = {
      title: input.title.trim().slice(0, 140),
      subtitle: input.subtitle.trim().slice(0, 140),
      category: input.category,
      durationLabel: input.durationLabel.trim().slice(0, 40),
      publishedDate: input.publishedDate.trim().slice(0, 40),
      type: input.type,
      description: input.description.trim().slice(0, 1000),
      isPublished: true,
      createdBy: auth.currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.type === 'interactive' && input.scenarioMode) {
      payload.scenarioMode = input.scenarioMode;
    }
    if (input.type === 'youtube' && input.videoUrl) {
      payload.videoUrl = input.videoUrl.trim().slice(0, 300);
    }
    try {
      await setDoc(doc(db, 'videos', id), payload);
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async function deleteVideo(id: string) {
    if (!auth.currentUser || !isAdmin) return;
    const path = `videos/${id}`;
    try {
      await deleteDoc(doc(db, 'videos', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  async function createNotice(input: CreateNoticeInput) {
    if (!auth.currentUser || !isAdmin) {
      throw new Error('Apenas administradores podem publicar avisos.');
    }
    const id = generateSafeDocId('notice');
    const path = `notices/${id}`;
    const payload: Record<string, unknown> = {
      title: input.title.trim().slice(0, 140),
      content: input.content.trim().slice(0, 1200),
      category: input.category,
      active: Boolean(input.active),
      createdBy: auth.currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.ctaLabel && input.ctaLabel.trim()) {
      payload.ctaLabel = input.ctaLabel.trim().slice(0, 60);
    }
    if (input.ctaWhatsAppText && input.ctaWhatsAppText.trim()) {
      payload.ctaWhatsAppText = input.ctaWhatsAppText.trim().slice(0, 300);
    }
    try {
      await setDoc(doc(db, 'notices', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async function toggleNoticeActive(id: string, active: boolean) {
    if (!auth.currentUser || !isAdmin) return;
    const path = `notices/${id}`;
    try {
      await updateDoc(doc(db, 'notices', id), {
        active,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async function deleteNotice(id: string) {
    if (!auth.currentUser || !isAdmin) return;
    const path = `notices/${id}`;
    try {
      await deleteDoc(doc(db, 'notices', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const value = useMemo<FirebaseContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      isBootstrapAdmin,
      authError,
      adminDrawerOpen,
      setAdminDrawerOpen,
      signInAsAdmin,
      signOutAdmin,
      cloudInstallations,
      cloudVideos,
      notices,
      siteVisits,
      visitsLoading,
      visitsError,
      refreshSiteVisits,
      createInstallation,
      toggleInstallationPublished,
      deleteInstallation,
      createVideo,
      deleteVideo,
      createNotice,
      toggleNoticeActive,
      deleteNotice,
    }),
    [
      user,
      authReady,
      isAdmin,
      isBootstrapAdmin,
      authError,
      adminDrawerOpen,
      cloudInstallations,
      cloudVideos,
      notices,
      siteVisits,
      visitsLoading,
      visitsError,
      refreshSiteVisits,
    ]
  );

  return (
    <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase deve ser usado dentro de FirebaseProvider.');
  }
  return ctx;
}
