import slideCss from '../styles/slides.css?raw'
import { sanitizeHtml } from './sanitize'
import type { Lesson, LessonContextOverride, StudentSlide } from '../types'
import { formatContextLine } from './resolveContext'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function buildStandaloneHtml(
  lesson: Lesson,
  context: LessonContextOverride | null,
): string {
  const title = escapeHtml(lesson.title)
  const meta = context ? escapeHtml(formatContextLine(context)) : ''
  const duration = escapeHtml(String(lesson.durationMinutes))

  const deck: StudentSlide[] =
    lesson.studentSlides.length > 0
      ? lesson.studentSlides
      : [
          {
            id: 'empty',
            title: 'Empty',
            html: '<p></p>',
            presenterNotes: '',
          },
        ]

  const slideBodies = deck.map((s) => {
    const safe = sanitizeHtml(s.html)
    const badge = escapeHtml(s.title)
    return `
    <section class="slide-slide" hidden>
      <div class="slide-deck-body">
        <p class="slide-deck-badge">${badge}</p>
        <div class="slide-deck-content">${safe}</div>
      </div>
    </section>`
  })

  const n = deck.length
  const dotsHtml = Array.from(
    { length: n },
    () => '<span class="slide-deck-dot" aria-current="false"></span>',
  ).join('')

  const script = `
(function(){
  var slides = [].slice.call(document.querySelectorAll('.slide-slide'));
  var i = 0;
  var countEl = document.getElementById('slide-count');
  function show(n) {
    if (!slides.length) return;
    i = (n + slides.length) % slides.length;
    slides.forEach(function(s, j) { s.hidden = j !== i; });
    if (countEl) countEl.textContent = (i + 1) + ' / ' + slides.length;
    document.querySelectorAll('.slide-deck-dot').forEach(function(d, j) {
      d.setAttribute('aria-current', j === i ? 'true' : 'false');
    });
  }
  document.addEventListener('keydown', function(e) {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
      e.preventDefault();
      show(i + 1);
    }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      show(i - 1);
    }
    if (e.key === 'Home') { e.preventDefault(); show(0); }
    if (e.key === 'End') { e.preventDefault(); show(slides.length - 1); }
  });
  show(0);
})();
`.trim()

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
${slideCss}
html, body { margin: 0; height: 100%; }
body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
.slide-shell { min-height: 100vh; display: flex; flex-direction: column; }
.slide-slide[hidden] { display: none !important; }
  </style>
</head>
<body>
  <div class="slide-deck slide-shell" role="application" aria-label="Lesson slides">
    <header class="slide-deck-header">
      <span class="slide-deck-title" style="font-size:1rem;font-weight:600;margin:0;">${title}</span>
      <span class="slide-deck-meta">${meta ? meta + ' · ' : ''}${duration} min</span>
    </header>
    ${slideBodies.join('\n')}
    <footer class="slide-deck-footer">
      <span id="slide-count" class="slide-deck-meta">1 / ${n}</span>
      <div class="slide-deck-dots" aria-hidden="true">
        ${dotsHtml}
      </div>
      <span class="slide-deck-hint">← → Space · Esc leaves browser fullscreen</span>
    </footer>
  </div>
  <script>${script}</script>
</body>
</html>`
}

export function downloadHtmlFile(filename: string, html: string) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.html') ? filename : `${filename}.html`
  a.click()
  URL.revokeObjectURL(url)
}
