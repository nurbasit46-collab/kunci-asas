import { CheckCircle2, Clock, ExternalLink, Lock, Pencil } from 'lucide-react';
import type {
  AnswerKeyLink,
  GradeLevel,
  GreenThemeConfig,
  SubjectMeta,
} from '../types';

interface SubjectCardProps {
  subject: SubjectMeta;
  grade: GradeLevel;
  record?: AnswerKeyLink;
  isAdmin: boolean;
  theme: GreenThemeConfig;
  onAdminEdit: (grade: GradeLevel, subjectId: SubjectMeta['id']) => void;
}

export function SubjectCard({
  subject,
  grade,
  record,
  isAdmin,
  theme,
  onAdminEdit,
}: SubjectCardProps) {
  const isAvailable = Boolean(record?.isOpen && record?.formUrl);

  return (
    <article
      className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors bg-white ${
        isAvailable ? theme.softBorder : 'border-slate-200'
      }`}
    >
      <div className="space-y-3">
        {/* Top Metadata Row — Zero-Pill unboxed text with typographic separator */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 min-w-0">
            <span className="font-medium text-slate-700 whitespace-nowrap">
              Kelas {grade}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{subject.category}</span>
          </div>

          {isAvailable ? (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tersedia</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Belum Dibuka</span>
            </div>
          )}
        </div>

        {/* Title matching user's exact format: e.g. Bahasa Indonesia Kelas 7 */}
        <div>
          <h3 className="text-lg font-bold text-slate-900 tracking-tight leading-snug">
            {subject.name} Kelas {grade}
          </h3>
        </div>

        {/* Status Description & Note */}
        {isAvailable ? (
          <div className="space-y-1.5">
            <p className="text-sm text-slate-600 leading-relaxed">
              {record?.note?.trim()
                ? record.note
                : 'Link Google Form pengisian kunci jawaban sudah dibuka dan siap diakses.'}
            </p>
            {record?.updatedAt && (
              <p className="text-xs text-slate-400 font-mono-nums">
                Diperbarui {record.updatedAt}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            <p className="text-sm text-slate-500 leading-relaxed">
              Link Google Form belum dibuka oleh panitia ASAS. Silakan cek
              kembali secara berkala.
            </p>
            {record?.note?.trim() && (
              <p className="text-xs text-slate-500 italic">
                Catatan: {record.note}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Card Action Footer — Student view has NO edit/add buttons */}
      <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
        {isAvailable && record?.formUrl ? (
          <a
            href={record.formUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl active:scale-[0.99] text-sm font-medium inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${theme.primaryBtn}`}
          >
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Buka Google Form</span>
          </a>
        ) : (
          <div
            aria-disabled="true"
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 text-slate-500 text-sm font-medium inline-flex items-center justify-center gap-2 select-none whitespace-nowrap"
          >
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Belum Dibuka</span>
          </div>
        )}

        {isAdmin && (
          <button
            type="button"
            onClick={() => onAdminEdit(grade, subject.id)}
            aria-label={`Atur link ${subject.name} Kelas ${grade}`}
            className="min-h-[44px] min-w-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{record ? 'Edit' : 'Isi'}</span>
          </button>
        )}
      </div>
    </article>
  );
}
