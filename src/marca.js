// Marca CUEVA: órbita paramétrica oficial (03 CUEVA info · TRIAT, media/cueva_mark_*.svg).
// Los trazos neutros usan currentColor para adaptarse al tema; los acentos conservan la paleta oficial.
export function cuevaMark({ size = 40, draw = false, title = 'CUEVA' } = {}) {
  const d = n => draw ? ` class="draw d${n}"` : ''
  return `<svg viewBox="0 0 240 240" width="${size}" height="${size}" role="img" aria-label="${title}"><title>${title}</title>
  <g fill="none" stroke-linejoin="miter" stroke-miterlimit="10">
    <circle${d(1)} cx="120" cy="120" r="92" stroke="currentColor" stroke-width="${size < 60 ? 6 : 1.6}"/>
    <polygon${d(2)} points="91.56,74.75 91.56,89.25 79.00,96.50 66.44,89.25 66.44,74.75 79.00,67.50" stroke="#56DCE6" stroke-width="${size < 60 ? 5 : 1.5}"/>
    <path d="M91.8 82H97.2" stroke="#00D4AA" stroke-width="${size < 60 ? 4 : 1.3}"/><rect x="97.2" y="80.1" width="3.8" height="3.8" stroke="#00D4AA" stroke-width="${size < 60 ? 3 : 1.3}"/>
    <rect${d(2)} x="130" y="72" width="37" height="18" stroke="currentColor" stroke-width="${size < 60 ? 5 : 1.5}"/>
    <path d="M148.5 90V95" stroke="#0EA5E9" stroke-width="${size < 60 ? 4 : 1.3}"/><rect x="146.7" y="95" width="3.6" height="3.6" stroke="#0EA5E9" stroke-width="${size < 60 ? 3 : 1.3}"/>
    <rect${d(3)} x="70" y="139" width="27" height="27" stroke="currentColor" stroke-width="${size < 60 ? 5 : 1.5}"/>
    <path d="M97 152.5H102.3" stroke="#FF6B4A" stroke-width="${size < 60 ? 4 : 1.3}"/><rect x="102.3" y="150.7" width="3.6" height="3.6" stroke="#FF6B4A" stroke-width="${size < 60 ? 3 : 1.3}"/>
    <rect${d(4)} x="116" y="168" width="45" height="18" stroke="#0EA5E9" stroke-width="${size < 60 ? 5 : 1.5}"/>
    <path d="M161 177H166.2" stroke="#00D4AA" stroke-width="${size < 60 ? 4 : 1.3}"/><rect x="166.2" y="175.2" width="3.6" height="3.6" stroke="#00D4AA" stroke-width="${size < 60 ? 3 : 1.3}"/>
    <circle cx="176" cy="177" r="${size < 60 ? 7 : 3.7}" fill="#00D4AA" stroke="none"/>
    <circle cx="120" cy="120" r="${size < 60 ? 5 : 2}" fill="#F59E0B" stroke="none"/>
  </g></svg>`
}
export const faviconHref = () => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="104" fill="#05070A"/><g transform="translate(16 16) scale(2)">${cuevaMark({ size: 240 }).replace(/currentColor/g, '#FFFFFF').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g></svg>`)
