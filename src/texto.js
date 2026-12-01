// Pequenas funções de texto usadas em todo o projeto.

/** Sem acento, minúsculo, só letras e números separados por um espaço. "E-mail Institucional" → "e mail institucional" */
export const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Junta espaços repetidos e tira os das pontas. */
export const sp = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()

export const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios)

let seq = 0
export const uid = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 7)

const MINUSCULAS = ['da', 'de', 'do', 'das', 'dos', 'e']

/** "ANA BEATRIZ LIMA" ou "ana beatriz lima" → "Ana Beatriz Lima". Nomes já com maiúsculas e minúsculas ficam como estão. */
export function arrumaNome(s) {
  s = sp(s)
  if (s !== s.toUpperCase() && s !== s.toLowerCase()) return s
  return s
    .toLowerCase()
    .split(' ')
    .map((w, i) => (i > 0 && MINUSCULAS.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
}

/** "TECNOLOGIA" → "Tecnologia" */
export function arrumaArea(s) {
  s = sp(s)
  return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : ''
}

/** "Ana Beatriz Lima" → "AL"; ignora "da", "de" etc. */
export function iniciais(nome) {
  const w = sp(nome)
    .split(' ')
    .filter((x) => x && !MINUSCULAS.includes(x.toLowerCase()))
  return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase()
}
