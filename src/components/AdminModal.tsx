import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  KeyRound,
  Link2,
  LogOut,
  Palette,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  type AnswerKeyLink,
  buildAnswerKeyId,
  FORM_URL_MAX_LENGTH,
  GRADES,
  type GradeLevel,
  GREEN_THEMES,
  type GreenThemeId,
  normalizeExternalUrl,
  NOTE_MAX_LENGTH,
  SUBJECTS,
  type SubjectId,
  validateLinkInput,
} from '../types';
import { downloadStandaloneHtml } from '../utils/exportHtml';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  authToken: string | null;
  adminUsername: string | null;
  adminConfigured: boolean;
  onAuthSuccess: (token: string, username: string) => void;
  onLogout: () => void;
  recordsById: Record<string, AnswerKeyLink>;
  currentTheme: GreenThemeId;
  initialGrade: GradeLevel;
  initialSubjectId: SubjectId;
  onLinksUpdated: (
    nextLinks: Record<string, AnswerKeyLink>,
    nextTheme: GreenThemeId
  ) => void;
}

export function AdminModal({
  isOpen,
  onClose,
  authToken,
  adminUsername,
  adminConfigured,
  onAuthSuccess,
  onLogout,
  recordsById,
  currentTheme,
  initialGrade,
  initialSubjectId,
  onLinksUpdated,
}: AdminModalProps) {
  const [activeTab, setActiveTab] = useState<'links' | 'theme'>('links');

  // Login / first-run setup fields
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Link editor fields
  const [grade, setGrade] = useState<GradeLevel>(initialGrade);
  const [subjectId, setSubjectId] = useState<SubjectId>(initialSubjectId);
  const [formUrl, setFormUrl] = useState('');
  const [linkOpen, setLinkOpen] = useState(true);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setGrade(initialGrade);
      setSubjectId(initialSubjectId);
      setErrorMsg(null);
      setSuccessMsg(null);
      setActiveTab('links');
    }
  }, [isOpen, initialGrade, initialSubjectId]);

  useEffect(() => {
    const keyId = buildAnswerKeyId(grade, subjectId);
    const existing = recordsById[keyId];
    if (existing) {
      setFormUrl(existing.formUrl || '');
      setLinkOpen(Boolean(existing.isOpen && existing.formUrl));
      setNote(existing.note || '');
    } else {
      setFormUrl('');
      setLinkOpen(true);
      setNote('');
    }
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [grade, subjectId, recordsById]);

  if (!isOpen) return null;

  const selectedKeyId = buildAnswerKeyId(grade, subjectId);
  const existingRecord = recordsById[selectedKeyId];
  const selectedSubject = SUBJECTS.find((s) => s.id === subjectId) ?? SUBJECTS[0];

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedUser = usernameInput.trim();
    if (!trimmedUser || !passwordInput) {
      setErrorMsg('Username dan password wajib diisi.');
      return;
    }

    setAuthLoading(true);
    try {
      const endpoint = adminConfigured
        ? '/api/admin/login'
        : '/api/admin/setup';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: trimmedUser,
          password: passwordInput,
        }),
      });
      const data = (await resp.json()) as {
        token?: string;
        username?: string;
        error?: string;
      };
      if (!resp.ok || !data.token || !data.username) {
        setErrorMsg(data.error || 'Gagal melakukan autentikasi admin.');
        return;
      }
      setPasswordInput('');
      onAuthSuccess(data.token, data.username);
    } catch {
      setErrorMsg('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const normalizedUrl = normalizeExternalUrl(formUrl);
    const trimmedNote = note.trim();
    const validationError = validateLinkInput(
      normalizedUrl,
      linkOpen,
      trimmedNote
    );

    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSaving(true);
    try {
      const resp = await fetch(`/api/links/${selectedKeyId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          subjectId,
          grade,
          formUrl: normalizedUrl,
          isOpen: linkOpen,
          note: trimmedNote,
        }),
      });
      const data = (await resp.json()) as {
        links?: Record<string, AnswerKeyLink>;
        theme?: GreenThemeId;
        error?: string;
      };
      if (resp.status === 401) {
        onLogout();
        setErrorMsg(data.error || 'Sesi berakhir. Silakan login kembali.');
        return;
      }
      if (!resp.ok || !data.links) {
        setErrorMsg(data.error || 'Gagal menyimpan tautan.');
        return;
      }
      setFormUrl(normalizedUrl);
      onLinksUpdated(data.links, data.theme || currentTheme);
      setSuccessMsg(
        `Link Google Form ${selectedSubject.name} Kelas ${grade} berhasil disimpan.`
      );
    } catch {
      setErrorMsg('Gagal menyimpan ke server.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!authToken || !existingRecord) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const resp = await fetch(`/api/links/${selectedKeyId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = (await resp.json()) as {
        links?: Record<string, AnswerKeyLink>;
        theme?: GreenThemeId;
        error?: string;
      };
      if (resp.status === 401) {
        onLogout();
        setErrorMsg(data.error || 'Sesi berakhir. Silakan login kembali.');
        return;
      }
      if (!resp.ok || !data.links) {
        setErrorMsg(data.error || 'Gagal mereset status tautan.');
        return;
      }
      setFormUrl('');
      setNote('');
      setLinkOpen(true);
      onLinksUpdated(data.links, data.theme || currentTheme);
      setSuccessMsg(
        `${selectedSubject.name} Kelas ${grade} dikembalikan ke status Belum Dibuka.`
      );
    } catch {
      setErrorMsg('Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  const handleThemeChange = async (nextTheme: GreenThemeId) => {
    if (!authToken) return;
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const resp = await fetch('/api/theme', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ theme: nextTheme }),
      });
      const data = (await resp.json()) as {
        links?: Record<string, AnswerKeyLink>;
        theme?: GreenThemeId;
        error?: string;
      };
      if (resp.status === 401) {
        onLogout();
        setErrorMsg(data.error || 'Sesi berakhir. Silakan login kembali.');
        return;
      }
      if (!resp.ok || !data.links) {
        setErrorMsg(data.error || 'Gagal mengganti tema warna.');
        return;
      }
      onLinksUpdated(data.links, data.theme || nextTheme);
      setSuccessMsg(
        `Tema warna diubah ke ${GREEN_THEMES[nextTheme].label}.`
      );
    } catch {
      setErrorMsg('Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="bg-white w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
              {authToken ? (
                <Link2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <KeyRound className="w-4 h-4" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="admin-modal-title"
                className="text-base font-bold text-slate-900 truncate"
              >
                {authToken ? 'Kelola Link Google Form' : 'Login Admin PWA'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {authToken
                  ? 'Panel Admin ASAS SMPN 1 Sukowono'
                  : 'Hanya admin yang dapat menambah & mengubah link'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel admin"
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-800 flex items-start gap-2"
            >
              <Check className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          {!authToken ? (
            /* LOGIN / FIRST-RUN SETUP FORM */
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {!adminConfigured && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-1.5">
                  <p className="text-xs font-bold text-emerald-900">
                    Aktivasi Akun Admin Pertama Kali
                  </p>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    Tentukan username dan password admin sekolah Anda untuk
                    mengunci akses pengeditan link Google Form.
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-login-user"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Username Admin
                </label>
                <input
                  id="admin-login-user"
                  type="text"
                  autoComplete="username"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Masukkan username admin"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-login-pass"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password Admin
                </label>
                <input
                  id="admin-login-pass"
                  type="password"
                  autoComplete={
                    adminConfigured ? 'current-password' : 'new-password'
                  }
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Masukkan password admin"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>
                  {authLoading
                    ? 'Memverifikasi...'
                    : adminConfigured
                      ? 'Masuk sebagai Admin'
                      : 'Aktifkan & Masuk Admin'}
                </span>
              </button>
            </form>
          ) : (
            /* AUTHENTICATED ADMIN WORKSPACE */
            <>
              {/* Account Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50/70 border border-emerald-200 px-4 py-3">
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck
                    className="w-4 h-4 text-emerald-700 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-emerald-950 truncate">
                    Admin aktif: {adminUsername}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="text-xs font-semibold text-slate-600 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer py-1 px-2"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </div>

              {/* Admin Tabs */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('links');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'links'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Atur Link Mapel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('theme');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                    activeTab === 'theme'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tema Hijau &amp; HTML</span>
                </button>
              </div>

              {activeTab === 'links' ? (
                <form onSubmit={handleSaveLink} className="space-y-4">
                  {/* Subject Selection */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="admin-subject-select"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Mata Pelajaran
                    </label>
                    <select
                      id="admin-subject-select"
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value as SubjectId)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                    >
                      {SUBJECTS.map((subj) => {
                        const rec =
                          recordsById[buildAnswerKeyId(grade, subj.id)];
                        const ready = Boolean(rec?.isOpen && rec?.formUrl);
                        return (
                          <option key={subj.id} value={subj.id}>
                            {subj.name} —{' '}
                            {ready ? 'Tersedia' : 'Belum Dibuka'}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Grade Selection */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-700">
                      Jenjang Kelas
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {GRADES.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setGrade(g.id)}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            grade === g.id
                              ? 'bg-emerald-800 border-emerald-800 text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Google Form URL */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="admin-form-url"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Link Google Form ({selectedSubject.name} Kelas {grade})
                      </label>
                      {formUrl.trim() && (
                        <a
                          href={normalizeExternalUrl(formUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-emerald-800 hover:underline inline-flex items-center gap-1"
                        >
                          <span>Uji Link</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <input
                      id="admin-form-url"
                      type="url"
                      maxLength={FORM_URL_MAX_LENGTH}
                      value={formUrl}
                      onChange={(e) => setFormUrl(e.target.value)}
                      placeholder="https://docs.google.com/forms/d/... atau https://forms.gle/..."
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                    />
                  </div>

                  {/* Status Switch */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-700">
                      Status Tampilan Siswa
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setLinkOpen(true)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          linkOpen
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Dibuka (Tersedia)
                      </button>
                      <button
                        type="button"
                        onClick={() => setLinkOpen(false)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          !linkOpen
                            ? 'bg-amber-700 border-amber-700 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Tutup (Belum Dibuka)
                      </button>
                    </div>
                  </div>

                  {/* Optional Note */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="admin-note"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Catatan Singkat (Opsional)
                      </label>
                      <span className="text-xs text-slate-400 font-mono-nums">
                        {note.length}/{NOTE_MAX_LENGTH}
                      </span>
                    </div>
                    <input
                      id="admin-note"
                      type="text"
                      maxLength={NOTE_MAX_LENGTH}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Contoh: Form kunci jawaban PG & Uraian"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
                    {existingRecord && (
                      <button
                        type="button"
                        onClick={handleReset}
                        disabled={saving}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-700 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>Reset Status</span>
                      </button>
                    )}

                    <button
                      type="submit"
                      disabled={saving}
                      className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{saving ? 'Menyimpan...' : 'Simpan Link'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                /* THEME & EXPORT HTML TAB */
                <div className="space-y-5">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-700">
                      Pilihan Warna Hijau Portal
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {(Object.keys(GREEN_THEMES) as GreenThemeId[]).map(
                        (themeKey) => {
                          const item = GREEN_THEMES[themeKey];
                          const isSelected = currentTheme === themeKey;
                          return (
                            <button
                              key={themeKey}
                              type="button"
                              disabled={saving}
                              onClick={() => void handleThemeChange(themeKey)}
                              className={`min-h-[48px] p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                                isSelected
                                  ? 'border-emerald-800 bg-emerald-50 text-emerald-950 font-semibold'
                                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-md bg-gradient-to-br ${item.heroBg} shrink-0`}
                                aria-hidden="true"
                              />
                              <span className="text-xs">{item.label}</span>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 space-y-2.5">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-900">
                        Unduh File HTML Mandiri
                      </p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Ekspor seluruh link Google Form dan tema warna hijau saat
                        ini ke dalam satu file HTML siap pakai.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        downloadStandaloneHtml(recordsById, currentTheme);
                        setSuccessMsg('File HTML mandiri berhasil diunduh.');
                      }}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Unduh File HTML Siap Pakai</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
