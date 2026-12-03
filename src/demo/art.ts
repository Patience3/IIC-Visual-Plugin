function svgUri(markup: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
}

export const courtyardImage = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <rect width="640" height="360" fill="#d7ecf5"/>
  <rect y="230" width="640" height="130" fill="#7d9a62"/>
  <rect x="70" y="120" width="150" height="140" fill="#f4efe6" stroke="#6b4b2a" stroke-width="4"/>
  <rect x="250" y="80" width="170" height="180" fill="#fffaf3" stroke="#6b4b2a" stroke-width="4"/>
  <rect x="450" y="140" width="120" height="120" fill="#f4efe6" stroke="#6b4b2a" stroke-width="4"/>
  <rect x="300" y="180" width="40" height="80" fill="#6b4b2a"/>
  <circle cx="120" cy="250" r="18" fill="#1f1a17"/>
  <circle cx="210" cy="246" r="18" fill="#1f1a17"/>
  <circle cx="520" cy="250" r="18" fill="#1f1a17"/>
</svg>`)

export const participationImage = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <rect width="640" height="360" fill="#fffaf3"/>
  <text x="32" y="48" font-family="Georgia, serif" font-size="28" fill="#221c16">Participation</text>
  <rect x="80" y="180" width="80" height="120" fill="#6b4b2a"/>
  <rect x="250" y="90" width="80" height="210" fill="#2f5d50"/>
  <rect x="420" y="140" width="80" height="160" fill="#b45309"/>
  <text x="78" y="330" font-family="Georgia, serif" font-size="20" fill="#221c16">Week 1 · 42</text>
  <text x="248" y="330" font-family="Georgia, serif" font-size="20" fill="#221c16">Week 2 · 78</text>
  <text x="418" y="330" font-family="Georgia, serif" font-size="20" fill="#221c16">Week 3 · 61</text>
</svg>`)

export const ornamentImage = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="24" viewBox="0 0 120 24">
  <path d="M4 12 H116" stroke="#6b4b2a" stroke-width="2"/>
  <circle cx="60" cy="12" r="4" fill="#6b4b2a"/>
</svg>`)
