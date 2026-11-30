import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  KeyRound,
  Link2,
} from 'lucide-react';
import { AdminModal } from './components/AdminModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SubjectCard } from './components/SubjectCard';
import {
  type AnswerKeyLink,
  buildAnswerKeyId,
  GRADES,
  type GradeLevel,
  GREEN_THEMES,
  type GreenThemeId,
  SUBJECTS,
  type SubjectId,
} from './types';

function PortalContent() {
  const [recordsById, setRecordsById] = useState<Record<string, AnswerKeyLink>>(
    {}
  );
  const [themeId, setThemeId] = useState<GreenThemeId>('emerald');
  const [loadingData, setLoadingData] = useState(true);

  // null = Menu Utama (Daftar 7 Mapel), SubjectId = Tampilan Link Kelas 7, 8, 9 untuk mapel tersebut
  const [activeSubjectId, setActiveSubjectId] = useState<SubjectId | null>(
    null
  );

  // Admin auth state kept strictly in JS memory (never stored in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);
  const [adminConfigured, setAdminConfigured] = useState<boolean>(true);

  // Admin modal state
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [modalInitialGrade, setModalInitialGrade] = useState<GradeLevel>('7');
  const [modalInitialSubject, setModalInitialSubject] =
    useState<SubjectId>('bahasa-indonesia');

  const isAdmin = Boolean(authToken);
  const theme = GREEN_THEMES[themeId] || GREEN_THEMES.emerald;

  // Fetch initial public links & admin configuration status
  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const [linksRes, statusRes] = await Promise.all([
          fetch('/api/links'),
          fetch('/api/admin/status'),
        ]);
        if (!active) return;

        if (linksRes.ok) {
          const linksData = (await linksRes.json()) as {
            links?: Record<string, AnswerKeyLink>;
            theme?: GreenThemeId;
          };
          if (linksData.links) {
            setRecordsById(linksData.links);
          }
          if (linksData.theme && GREEN_THEMES[linksData.theme]) {
            setThemeId(linksData.theme);
          }
        }

        if (statusRes.ok) {
          const statusData = (await statusRes.json()) as {
            configured?: boolean;
          };
          setAdminConfigured(Boolean(statusData.configured));
        }
      } catch {
        // Offline cached shell falls back cleanly
      } finally {
        if (active) setLoadingData(false);
      }
    };

    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const totalPackages = GRADES.length * SUBJECTS.length;

  const availableCount = useMemo(() => {
    let count = 0;
    for (const grade of GRADES) {
      for (const subject of SUBJECTS) {
        const rec = recordsById[buildAnswerKeyId(grade.id, subject.id)];
        if (rec?.isOpen && rec?.formUrl) {
          count += 1;
        }
      }
    }
    return count;
  }, [recordsById]);

  const activeSubject = useMemo(
    () => SUBJECTS.find((s) => s.id === activeSubjectId) ?? null,
    [activeSubjectId]
  );

  const openAdminModal = (grade: GradeLevel, subjectId: SubjectId) => {
    setModalInitialGrade(grade);
    setModalInitialSubject(subjectId);
    setAdminModalOpen(true);
  };

  const handleSelectSubject = (subjectId: SubjectId | null) => {
    setActiveSubjectId(subjectId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className={`min-h-screen flex flex-col ${theme.softSurface} text-slate-900`}
    >
      {/* Top Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-40 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-emerald-200/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleSelectSubject(null)}
            className="text-base sm:text-lg font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            SMPN 1 Sukowono
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => handleSelectSubject(null)}
              className="hover:text-emerald-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Daftar Mapel
            </button>
            <a
              href="#panduan"
              className="hover:text-emerald-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Panduan
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() =>
                openAdminModal(
                  '7',
                  activeSubjectId ? activeSubjectId : 'bahasa-indonesia'
                )
              }
              className={`min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.primaryBtn}`}
            >
              {isAdmin ? (
                <>
                  <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Kelola Link</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Login Admin</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Colored Green Hero Banner with Layered SVG Pattern */}
        <section
          className={`relative overflow-hidden bg-gradient-to-br ${theme.heroBg} text-white py-9 sm:py-12 border-b border-emerald-950/20`}
        >
          {/* Subtle geometric lattice pattern in background */}
          <svg
            aria-hidden="true"
            className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
          >
            <defs>
              <pattern
                id="school-grid-pattern"
                width="36"
                height="36"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 36 0 L 0 0 0 36"
                  fill="none"
                  stroke={theme.heroPatternColor}
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#school-grid-pattern)" />
          </svg>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs sm:text-sm font-medium text-emerald-200">
                  Asesmen Sumatif Akhir Semester · SMPN 1 Sukowono
                </p>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight text-balance">
                  Portal Kunci Jawaban ASAS
                </h1>
                <p className="text-sm sm:text-base text-emerald-100 leading-relaxed">
                  {activeSubject
                    ? `Daftar link Google Form kunci jawaban mata pelajaran ${activeSubject.name} untuk Kelas 7, 8, dan 9.`
                    : 'Pilih mata pelajaran di bawah ini untuk membuka tautan Google Form pengisian kunci jawaban Kelas 7, 8, dan 9.'}
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <PWAInstallButton />
                </div>
              </div>

              {/* Clean unboxed summary figures on dark green surface */}
              <div className="grid grid-cols-3 gap-6 sm:gap-8 pt-4 lg:pt-0 border-t lg:border-t-0 border-emerald-700/60 shrink-0">
                <div>
                  <p className="text-xs text-emerald-200">Mata Pelajaran</p>
                  <p className="text-lg sm:text-xl font-bold text-white font-mono-nums mt-0.5">
                    {SUBJECTS.length} Mapel
                  </p>
                </div>
                <div>
                  <p className="text-xs text-emerald-200">Jenjang</p>
                  <p className="text-lg sm:text-xl font-bold text-white font-mono-nums mt-0.5">
                    Kelas 7–9
                  </p>
                </div>
                <div>
                  <p className="text-xs text-emerald-200">Link Tersedia</p>
                  <p className="text-lg sm:text-xl font-bold text-emerald-200 font-mono-nums mt-0.5">
                    {availableCount}/{totalPackages}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Green Palette Quick Picker for Admin */}
        {isAdmin && (
          <div className="bg-white border-b border-emerald-200/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-emerald-900">
                Mode Admin Aktif ({adminUsername}) — Anda dapat mengisi &amp;
                mengubah link serta tema warna hijau.
              </span>
              <div className="flex items-center gap-1.5">
                {(Object.keys(GREEN_THEMES) as GreenThemeId[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={async () => {
                      if (!authToken) return;
                      const resp = await fetch('/api/theme', {
                        method: 'PUT',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${authToken}`,
                        },
                        body: JSON.stringify({ theme: key }),
                      });
                      if (resp.ok) {
                        const data = (await resp.json()) as {
                          theme?: GreenThemeId;
                        };
                        if (data.theme) setThemeId(data.theme);
                      }
                    }}
                    className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      themeId === key
                        ? theme.activeTab
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {GREEN_THEMES[key].label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main Content: View 1 (Daftar Mapel) OR View 2 (Kelas 7, 8, 9 untuk Mapel Terpilih) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          {!activeSubject ? (
            /* VIEW 1: MENU UTAMA DAFTAR MATA PELAJARAN */
            <div className="space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-emerald-200/80">
                <div className="flex items-baseline gap-3">
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                    Daftar Mata Pelajaran
                  </h2>
                  <span className="text-xs text-slate-600">
                    Pilih mapel untuk melihat kelas 7, 8, dan 9
                  </span>
                </div>
                <span className="text-xs font-medium text-emerald-800 font-mono-nums">
                  {SUBJECTS.length} Mata Pelajaran
                </span>
              </div>

              {loadingData ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {SUBJECTS.map((s) => (
                    <div
                      key={s.id}
                      className="h-44 rounded-2xl border border-emerald-200/70 bg-white p-5 animate-pulse flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="h-3.5 w-24 bg-emerald-100 rounded" />
                        <div className="h-5 w-40 bg-slate-200 rounded" />
                      </div>
                      <div className="h-10 w-full bg-emerald-50 rounded-xl" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {SUBJECTS.map((subject) => {
                    const openInSubject = GRADES.filter((g) => {
                      const rec =
                        recordsById[buildAnswerKeyId(g.id, subject.id)];
                      return Boolean(rec?.isOpen && rec?.formUrl);
                    }).length;

                    return (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => handleSelectSubject(subject.id)}
                        className={`group text-left rounded-2xl border bg-white p-5 flex flex-col justify-between gap-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${theme.softBorder}`}
                      >
                        <div className="space-y-3 w-full">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-slate-500 font-medium">
                              Kelas 7 · 8 · 9
                            </span>
                            <span
                              className={`font-semibold font-mono-nums ${
                                openInSubject > 0
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {openInSubject > 0
                                ? `${openInSubject}/3 Tersedia`
                                : 'Belum Dibuka'}
                            </span>
                          </div>

                          <div>
                            <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-900 transition-colors">
                              {subject.name}
                            </h3>
                            <p className="text-sm text-slate-500 mt-0.5">
                              {subject.category}
                            </p>
                          </div>
                        </div>

                        <div
                          className={`pt-3 border-t border-slate-100 w-full flex items-center justify-between text-sm font-semibold ${theme.accentText}`}
                        >
                          <span>Buka Kelas 7, 8 &amp; 9</span>
                          <ChevronRight
                            className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* VIEW 2: DAFTAR LINK KELAS 7, 8, DAN 9 UNTUK MAPEL TERPILIH */
            <div className="space-y-6">
              {/* Back & Admin Action (Admin button hidden from students) */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleSelectSubject(null)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-emerald-200 bg-white hover:bg-emerald-50 text-slate-800 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Kembali ke Daftar Mapel</span>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openAdminModal('7', activeSubject.id)}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-emerald-300 bg-emerald-100/70 hover:bg-emerald-100 text-emerald-950 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Link2 className="w-4 h-4" aria-hidden="true" />
                      <span>Tambah / Edit Link {activeSubject.shortName}</span>
                    </button>
                  )}
                </div>

                {/* Quick Switcher across all 7 subjects */}
                <div
                  role="group"
                  aria-label="Ganti mata pelajaran"
                  className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
                >
                  {SUBJECTS.map((subj) => (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => setActiveSubjectId(subj.id)}
                      className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        subj.id === activeSubject.id
                          ? theme.activeTab
                          : 'bg-white border-emerald-200/80 text-slate-700 hover:bg-emerald-50'
                      }`}
                    >
                      {subj.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Section Header */}
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-emerald-200/80">
                <div className="flex items-baseline gap-3">
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                    {activeSubject.name}
                  </h2>
                  <span className="text-xs sm:text-sm text-slate-500">
                    {activeSubject.category}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-emerald-900 font-mono-nums">
                  {
                    GRADES.filter((g) => {
                      const rec =
                        recordsById[buildAnswerKeyId(g.id, activeSubject.id)];
                      return Boolean(rec?.isOpen && rec?.formUrl);
                    }).length
                  }{' '}
                  dari 3 kelas tersedia
                </p>
              </div>

              {/* 3 Cards for Kelas 7, Kelas 8, and Kelas 9 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {GRADES.map((gradeItem) => {
                  const keyId = buildAnswerKeyId(
                    gradeItem.id,
                    activeSubject.id
                  );
                  return (
                    <SubjectCard
                      key={keyId}
                      subject={activeSubject}
                      grade={gradeItem.id}
                      record={recordsById[keyId]}
                      isAdmin={isAdmin}
                      theme={theme}
                      onAdminEdit={openAdminModal}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Guide Section */}
        <section
          id="panduan"
          className="bg-white border-t border-emerald-200/80 py-10 scroll-mt-16"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex items-center gap-2.5">
              <BookOpen
                className={`w-5 h-5 shrink-0 ${theme.accentText}`}
                aria-hidden="true"
              />
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Panduan Akses Siswa
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-slate-900">
                  01. Pilih Mata Pelajaran
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Pada menu utama, ketuk salah satu kartu mata pelajaran (misal
                  Bahasa Indonesia) untuk melihat daftar Kelas 7, 8, dan 9.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-slate-900">
                  02. Cek Status Tautan
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Jika tertulis Belum Dibuka, artinya panitia belum merilis
                  link Google Form untuk kelas dan mata pelajaran tersebut.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-slate-900">
                  03. Buka Google Form
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Saat status sudah Tersedia, ketuk tombol Buka Google Form
                  untuk mengisi atau melihat kunci jawaban.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Institutional Footer */}
      <footer className="bg-white border-t border-emerald-200/80 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            &copy; {new Date().getFullYear()} SMPN 1 Sukowono · Panitia ASAS
          </p>
          <button
            type="button"
            onClick={() =>
              openAdminModal(
                '7',
                activeSubjectId ? activeSubjectId : 'bahasa-indonesia'
              )
            }
            className="text-emerald-800 hover:text-emerald-950 font-medium hover:underline underline-offset-4 cursor-pointer py-1"
          >
            {isAdmin ? `Kelola Link (${adminUsername})` : 'Login Admin PWA'}
          </button>
        </div>
      </footer>

      {/* Admin Login & Management Modal */}
      <AdminModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        authToken={authToken}
        adminUsername={adminUsername}
        adminConfigured={adminConfigured}
        onAuthSuccess={(token, username) => {
          setAuthToken(token);
          setAdminUsername(username);
          setAdminConfigured(true);
        }}
        onLogout={() => {
          setAuthToken(null);
          setAdminUsername(null);
        }}
        recordsById={recordsById}
        currentTheme={themeId}
        initialGrade={modalInitialGrade}
        initialSubjectId={modalInitialSubject}
        onLinksUpdated={(nextLinks, nextTheme) => {
          setRecordsById(nextLinks);
          if (nextTheme && GREEN_THEMES[nextTheme]) {
            setThemeId(nextTheme);
          }
        }}
      />

      {/* PWA Offline Indicator */}
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalContent />
    </ErrorBoundary>
  );
}
