export type SubjectId =
  | 'bahasa-indonesia'
  | 'pai'
  | 'matematika'
  | 'pend-pancasila'
  | 'bahasa-inggris'
  | 'ips'
  | 'ipa';

export type GradeLevel = '7' | '8' | '9';

export type GreenThemeId = 'emerald' | 'forest' | 'teal';

export interface GreenThemeConfig {
  id: GreenThemeId;
  label: string;
  heroBg: string;
  heroPatternColor: string;
  primaryBtn: string;
  accentText: string;
  softSurface: string;
  softBorder: string;
  activeTab: string;
}

export const GREEN_THEMES: Record<GreenThemeId, GreenThemeConfig> = {
  emerald: {
    id: 'emerald',
    label: 'Hijau Zamrud',
    heroBg: 'from-emerald-950 via-emerald-900 to-emerald-800',
    heroPatternColor: '#34d399',
    primaryBtn: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    accentText: 'text-emerald-800',
    softSurface: 'bg-emerald-50/50',
    softBorder: 'border-emerald-200 hover:border-emerald-400',
    activeTab: 'bg-emerald-800 border-emerald-800 text-white',
  },
  forest: {
    id: 'forest',
    label: 'Hijau Daun',
    heroBg: 'from-green-950 via-green-900 to-emerald-800',
    heroPatternColor: '#4ade80',
    primaryBtn: 'bg-green-700 hover:bg-green-800 text-white',
    accentText: 'text-green-800',
    softSurface: 'bg-green-50/50',
    softBorder: 'border-green-200 hover:border-green-400',
    activeTab: 'bg-green-800 border-green-800 text-white',
  },
  teal: {
    id: 'teal',
    label: 'Hijau Tosca',
    heroBg: 'from-teal-950 via-teal-900 to-emerald-800',
    heroPatternColor: '#2dd4bf',
    primaryBtn: 'bg-teal-700 hover:bg-teal-800 text-white',
    accentText: 'text-teal-800',
    softSurface: 'bg-teal-50/50',
    softBorder: 'border-teal-200 hover:border-teal-400',
    activeTab: 'bg-teal-800 border-teal-800 text-white',
  },
};

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  code: string;
  category: string;
}

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'bahasa-indonesia',
    name: 'Bahasa Indonesia',
    shortName: 'B. Indonesia',
    code: 'BIN',
    category: 'Bahasa & Sastra',
  },
  {
    id: 'pai',
    name: 'PAI',
    shortName: 'PAI',
    code: 'PAI',
    category: 'Pendidikan Agama',
  },
  {
    id: 'matematika',
    name: 'Matematika',
    shortName: 'Matematika',
    code: 'MTK',
    category: 'Sains & Numerasi',
  },
  {
    id: 'pend-pancasila',
    name: 'Pend. Pancasila',
    shortName: 'Pancasila',
    code: 'PPK',
    category: 'Kewarganegaraan',
  },
  {
    id: 'bahasa-inggris',
    name: 'Bahasa Inggris',
    shortName: 'B. Inggris',
    code: 'BIG',
    category: 'Bahasa Asing',
  },
  {
    id: 'ips',
    name: 'IPS',
    shortName: 'IPS',
    code: 'IPS',
    category: 'Ilmu Sosial',
  },
  {
    id: 'ipa',
    name: 'IPA',
    shortName: 'IPA',
    code: 'IPA',
    category: 'Ilmu Alam',
  },
];

export const GRADES: { id: GradeLevel; label: string; shortLabel: string }[] = [
  { id: '7', label: 'Kelas 7', shortLabel: 'Kls 7' },
  { id: '8', label: 'Kelas 8', shortLabel: 'Kls 8' },
  { id: '9', label: 'Kelas 9', shortLabel: 'Kls 9' },
];

export const FORM_URL_MAX_LENGTH = 500;
export const NOTE_MAX_LENGTH = 160;

export interface AnswerKeyLink {
  id: string;
  subjectId: SubjectId;
  grade: GradeLevel;
  formUrl: string;
  isOpen: boolean;
  note: string;
  updatedAt: string;
}

export function buildAnswerKeyId(grade: GradeLevel, subjectId: SubjectId): string {
  return `${grade}-${subjectId}`;
}

export function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://')) {
    return trimmed.replace('http://', 'https://');
  }
  if (!trimmed.startsWith('https://')) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function validateLinkInput(
  formUrl: string,
  isOpen: boolean,
  note: string
): string | null {
  const normalized = normalizeExternalUrl(formUrl);
  if (normalized.length > FORM_URL_MAX_LENGTH) {
    return `Tautan terlalu panjang (maksimal ${FORM_URL_MAX_LENGTH} karakter).`;
  }
  if (normalized) {
    try {
      const parsed = new URL(normalized);
      if (parsed.protocol !== 'https:') {
        return 'Tautan harus menggunakan protokol https:// yang valid.';
      }
      const allowedHost =
        parsed.hostname === 'docs.google.com' ||
        parsed.hostname === 'forms.gle' ||
        parsed.hostname === 'drive.google.com';
      if (!allowedHost) {
        return 'Gunakan tautan resmi Google Form (docs.google.com/forms atau forms.gle) atau Google Drive.';
      }
    } catch {
      return 'Format URL tidak valid. Contoh: https://forms.gle/... atau https://docs.google.com/forms/...';
    }
  }
  if (isOpen && normalized.length === 0) {
    return 'Masukkan link Google Form terlebih dahulu sebelum membuka status.';
  }
  if (note.trim().length > NOTE_MAX_LENGTH) {
    return `Catatan terlalu panjang (maksimal ${NOTE_MAX_LENGTH} karakter).`;
  }
  return null;
}
