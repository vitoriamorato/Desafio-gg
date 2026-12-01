// Criação de elementos. Dado da planilha entra sempre como texto (append de string vira nó de texto),
// nunca como HTML.

export const $ = (s) => document.querySelector(s)

/**
 * h('button', { class: 'btn', onclick: fn }, 'Texto', outroElemento)
 * Atributos com valor null/false são ignorados; "on..." vira addEventListener.
 */
export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue
    if (k === 'class') el.className = v
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (k in el && k !== 'list' && k !== 'form') el[k] = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  for (const x of filhos.flat()) {
    if (x == null || x === false) continue
    el.append(x.nodeType ? x : String(x))
  }
  return el
}

const SVG = 'http://www.w3.org/2000/svg'
const ICONES = {
  d: [['path', { d: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z' }]],
  a: [
    ['path', { d: 'M12 3 2 20h20z' }],
    ['path', { d: 'M12 10v4M12 17.5v.01' }],
  ],
  t: [
    ['rect', { x: 4, y: 4, width: 16, height: 17, rx: 3 }],
    ['path', { d: 'M8 2v4M16 2v4M8 11l2.5 2.5L16 9' }],
  ],
}

/** Ícone de traço: d = estrela (destaques), a = alerta (atenção), t = calendário (a fazer). */
export function icone(nome) {
  const s = document.createElementNS(SVG, 'svg')
  const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }
  for (const [k, v] of Object.entries(base)) s.setAttribute(k, v)
  for (const [tag, at] of ICONES[nome]) {
    const el = document.createElementNS(SVG, tag)
    for (const [k, v] of Object.entries(at)) el.setAttribute(k, v)
    s.append(el)
  }
  return s
}
