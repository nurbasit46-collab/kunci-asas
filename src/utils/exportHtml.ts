import {
  GRADES,
  type GreenThemeId,
  SUBJECTS,
  type AnswerKeyLink,
} from '../types';

const EXPORT_PALETTES: Record<
  GreenThemeId,
  { heroStart: string; heroEnd: string; accent: string; accentHover: string; bgTint: string }
> = {
  emerald: {
    heroStart: '#022c22',
    heroEnd: '#065f46',
    accent: '#047857',
    accentHover: '#065f46',
    bgTint: '#ecfdf5',
  },
  forest: {
    heroStart: '#052e16',
    heroEnd: '#166534',
    accent: '#15803d',
    accentHover: '#166534',
    bgTint: '#f0fdf4',
  },
  teal: {
    heroStart: '#042f2e',
    heroEnd: '#115e59',
    accent: '#0f766e',
    accentHover: '#115e59',
    bgTint: '#f0fdfa',
  },
};

export function buildStandaloneHtml(
  recordsById: Record<string, AnswerKeyLink>,
  themeId: GreenThemeId = 'emerald'
): string {
  const palette = EXPORT_PALETTES[themeId] || EXPORT_PALETTES.emerald;
  const safeDataJson = JSON.stringify(recordsById).replace(/</g, '\\u003c');
  const safeSubjectsJson = JSON.stringify(SUBJECTS).replace(/</g, '\\u003c');
  const safeGradesJson = JSON.stringify(GRADES).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="${palette.heroEnd}" />
  <title>Kunci Jawaban ASAS SMPN 1 Sukowono</title>
  <style>
    :root {
      --bg: ${palette.bgTint};
      --surface: #ffffff;
      --border: #d1fae5;
      --text: #0f172a;
      --muted: #475569;
      --accent: ${palette.accent};
      --accent-hover: ${palette.accentHover};
      --ok: #047857;
      --wait: #b45309;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 20;
      background: rgba(255, 255, 255, 0.96);
      border-bottom: 1px solid var(--border);
      backdrop-filter: blur(8px);
    }
    .container {
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 16px;
    }
    .topbar {
      height: 58px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      font-weight: 700;
      font-size: 16px;
      color: var(--text);
      text-decoration: none;
      white-space: nowrap;
    }
    .hero {
      background: linear-gradient(135deg, ${palette.heroStart}, ${palette.heroEnd});
      color: #ffffff;
      padding: 36px 0;
    }
    .kicker {
      font-size: 13px;
      font-weight: 600;
      color: #a7f3d0;
      margin: 0 0 6px;
    }
    h1 {
      font-size: clamp(24px, 4vw, 34px);
      line-height: 1.2;
      margin: 0 0 10px;
      letter-spacing: -0.02em;
    }
    .subtitle {
      margin: 0;
      color: #d1fae5;
      max-width: 660px;
      font-size: 15px;
    }
    main {
      padding: 28px 0 56px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(1, minmax(0, 1fr));
      gap: 16px;
    }
    @media (min-width: 640px) {
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (min-width: 960px) {
      .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    .card {
      background: var(--surface);
      border: 1px solid #cbd5e1;
      border-radius: 16px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 16px;
      text-align: left;
      transition: border-color 0.15s ease;
    }
    .card-btn {
      cursor: pointer;
      width: 100%;
      font: inherit;
      color: inherit;
    }
    .card-btn:hover {
      border-color: var(--accent);
    }
    .meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      color: var(--muted);
    }
    .status-ok { color: var(--ok); font-weight: 600; }
    .status-wait { color: var(--wait); font-weight: 600; }
    .card-title {
      font-size: 18px;
      font-weight: 700;
      margin: 6px 0 4px;
    }
    .card-desc {
      font-size: 14px;
      color: var(--muted);
      margin: 0;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 10px 16px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      border: 1px solid transparent;
      cursor: pointer;
      width: 100%;
    }
    .btn-primary {
      background: var(--accent);
      color: #ffffff;
    }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-disabled {
      background: #f1f5f9;
      color: #64748b;
      cursor: not-allowed;
    }
    .btn-back {
      width: auto;
      background: var(--surface);
      border-color: #cbd5e1;
      color: var(--text);
      margin-bottom: 18px;
    }
    .btn-back:hover { background: #f1f5f9; }
    .section-head {
      margin-bottom: 18px;
      padding-bottom: 12px;
      border-bottom: 1px solid #cbd5e1;
    }
    .section-head h2 {
      margin: 0 0 4px;
      font-size: 22px;
    }
    footer {
      border-top: 1px solid #cbd5e1;
      background: #ffffff;
      padding: 20px 0;
      font-size: 12px;
      color: var(--muted);
      text-align: center;
    }
  </style>
</head>
<body>
  <header>
    <div class="container topbar">
      <a href="#top" class="brand" onclick="selectSubject(null); return false;">SMPN 1 Sukowono</a>
      <span style="font-size: 13px; color: var(--muted);">Kunci Jawaban ASAS</span>
    </div>
  </header>

  <section class="hero" id="top">
    <div class="container">
      <p class="kicker">Asesmen Sumatif Akhir Semester · SMPN 1 Sukowono</p>
      <h1>Portal Kunci Jawaban ASAS</h1>
      <p class="subtitle">Pilih mata pelajaran untuk melihat tautan Google Form pengisian kunci jawaban Kelas 7, Kelas 8, dan Kelas 9.</p>
    </div>
  </section>

  <main class="container" id="app"></main>

  <footer>
    <div class="container">&copy; ${new Date().getFullYear()} SMPN 1 Sukowono · Panitia ASAS</div>
  </footer>

  <script>
    const SUBJECTS = ${safeSubjectsJson};
    const GRADES = ${safeGradesJson};
    const LINKS = ${safeDataJson};
    let activeSubjectId = null;

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function selectSubject(id) {
      activeSubjectId = id;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function render() {
      const root = document.getElementById('app');
      if (!activeSubjectId) {
        const cards = SUBJECTS.map((subj) => {
          let openCount = 0;
          GRADES.forEach((g) => {
            const rec = LINKS[g.id + '-' + subj.id];
            if (rec && rec.isOpen && rec.formUrl) openCount++;
          });
          const statusClass = openCount > 0 ? 'status-ok' : 'status-wait';
          const statusText = openCount > 0 ? openCount + '/3 Tersedia' : 'Belum Dibuka';
          return (
            '<button type="button" class="card card-btn" onclick="selectSubject(\\'' + subj.id + '\\')">' +
              '<div>' +
                '<div class="meta">' +
                  '<span>Kelas 7 · 8 · 9</span>' +
                  '<span class="' + statusClass + '">' + statusText + '</span>' +
                '</div>' +
                '<div class="card-title">' + escapeHtml(subj.name) + '</div>' +
                '<p class="card-desc">' + escapeHtml(subj.category) + '</p>' +
              '</div>' +
              '<div class="btn btn-primary" style="background:${palette.bgTint};color:${palette.accent};border-color:#a7f3d0;">Buka Daftar Kelas &rarr;</div>' +
            '</button>'
          );
        }).join('');
        root.innerHTML =
          '<div class="section-head"><h2>Daftar Mata Pelajaran</h2><p class="card-desc">Klik salah satu mata pelajaran untuk mengakses link Google Form Kelas 7, 8, dan 9.</p></div>' +
          '<div class="grid">' + cards + '</div>';
        return;
      }

      const subject = SUBJECTS.find((s) => s.id === activeSubjectId);
      if (!subject) {
        selectSubject(null);
        return;
      }

      const gradeCards = GRADES.map((g) => {
        const rec = LINKS[g.id + '-' + subject.id];
        const isAvailable = Boolean(rec && rec.isOpen && rec.formUrl);
        const noteText = isAvailable
          ? (rec.note ? escapeHtml(rec.note) : 'Link Google Form pengisian kunci jawaban sudah dibuka.')
          : 'Link Google Form belum dibuka oleh panitia ASAS. Silakan cek kembali secara berkala.';
        const actionHtml = isAvailable
          ? '<a class="btn btn-primary" href="' + escapeHtml(rec.formUrl) + '" target="_blank" rel="noopener noreferrer">Buka Google Form</a>'
          : '<div class="btn btn-disabled" aria-disabled="true">Belum Dibuka</div>';

        return (
          '<article class="card">' +
            '<div>' +
              '<div class="meta">' +
                '<span>' + escapeHtml(g.label) + '</span>' +
                '<span class="' + (isAvailable ? 'status-ok' : 'status-wait') + '">' + (isAvailable ? 'Tersedia' : 'Belum Dibuka') + '</span>' +
              '</div>' +
              '<div class="card-title">' + escapeHtml(subject.name + ' ' + g.label) + '</div>' +
              '<p class="card-desc">' + noteText + '</p>' +
            '</div>' +
            actionHtml +
          '</article>'
        );
      }).join('');

      root.innerHTML =
        '<button type="button" class="btn btn-back" onclick="selectSubject(null)">&larr; Kembali ke Daftar Mapel</button>' +
        '<div class="section-head"><h2>' + escapeHtml(subject.name) + '</h2><p class="card-desc">Pilih jenjang kelas untuk membuka Google Form pengisian kunci jawaban.</p></div>' +
        '<div class="grid">' + gradeCards + '</div>';
    }

    render();
  </script>
</body>
</html>`;
}

export function downloadStandaloneHtml(
  recordsById: Record<string, AnswerKeyLink>,
  themeId: GreenThemeId = 'emerald'
): void {
  const html = buildStandaloneHtml(recordsById, themeId);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'kunci-jawaban-asas-smpn1-sukowono.html';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
