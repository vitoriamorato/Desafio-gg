import { norm, sp, plural, uid } from './texto.js'

/*
 * Registros dentro da célula (Destaques, Pontos de atenção, Tarefas).
 * Um registro por linha da célula (também vale " | " como separador), no formato:
 *   Categoria (Projeto, dd/mm/aaaa hh:mm): descrição [status]
 * Projeto, data, hora e status são opcionais. Linha fora do formato vira registro sem categoria.
 */

/** d = destaques, a = pontos de atenção, t = tarefas */
export const CAT = {
  d: ['Atuação em projeto', 'Ponto forte', 'Entrega de destaque', 'Reconhecimento', 'Liderança', 'Outro'],
  a: ['Atraso', 'Problema em projeto', 'Comunicação', 'Ausência', 'Comportamento', 'Outro'],
  t: ['Entrega', 'Reunião', 'Tarefa', 'Outro'],
}
export const COL = { d: 'destaques', a: 'atencao', t: 'tarefas' }
export const TIPOS = ['d', 'a', 't']
export const GRAV = ['Baixa', 'Média', 'Alta']
export const SIT = ['Em aberto', 'Acompanhando', 'Resolvido']
const FEITO = ['feito', 'feita', 'concluido', 'concluida', 'ok', 'entregue', 'realizado', 'realizada']
const PEND = ['pendente', 'a fazer', 'aberto', 'em aberto']

/* ---------- datas ---------- */

export const pad = (n) => String(n).padStart(2, '0')
export const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
/** Date → "aaaa-mm-dd" (data local) */
export const isoDe = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
export const hoje = (agora = new Date()) => isoDe(agora)
/** "aaaa-mm-dd" → "dd/mm/aaaa" */
export const fmtData = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '')
  return m ? m[3] + '/' + m[2] + '/' + m[1] : iso || ''
}
/** "d/m/aa" ou "dd/mm/aaaa" → "aaaa-mm-dd" */
export const brParaIso = (s) => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(String(s).trim())
  if (!m) return ''
  return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + pad(m[2]) + '-' + pad(m[1])
}
/** Dias de hoje até a data (negativo = já passou). */
export function diasAte(iso, agora = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '')
  if (!m) return null
  const alvo = new Date(+m[1], +m[2] - 1, +m[3])
  const base = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  return Math.round((alvo - base) / 864e5)
}

/**
 * Texto do prazo de uma tarefa: "Hoje às 14:00", "Amanhã", "Em 5 dias · 06/12", "Atrasada há 2 dias".
 * c é a cor do selo: x = atrasada, h = hoje/amanhã, t = normal.
 */
export function prazo(e, agora = new Date()) {
  if (!e.data) return e.hora ? { txt: 'às ' + e.hora, c: 't' } : null
  const d = diasAte(e.data, agora)
  const hr = e.hora ? ' às ' + e.hora : ''
  if (e.feito || d > 7) return { txt: fmtData(e.data) + hr, c: 't' }
  if (d < 0) return { txt: 'Atrasada há ' + plural(-d, 'dia', 'dias'), c: 'x' }
  if (d === 0) return { txt: 'Hoje' + hr, c: 'h' }
  if (d === 1) return { txt: 'Amanhã' + hr, c: 'h' }
  return { txt: 'Em ' + d + ' dias · ' + fmtData(e.data).slice(0, 5) + hr, c: 't' }
}

/* ---------- ler e escrever ---------- */

/** Divide a célula em linhas de registro. */
export const linhasDaCelula = (s) =>
  String(s ?? '')
    .split(/\r?\n|\s\|\s/)
    .map((x) => x.trim())
    .filter(Boolean)

/** Registro vazio do tipo dado. */
export const novoRegistro = (tipo, dados = {}) => ({
  id: uid(),
  tipo,
  cat: '',
  proj: '',
  data: '',
  hora: '',
  txt: '',
  grav: '',
  sit: '',
  feito: false,
  stx: '',
  ...dados,
})

const RE_REGISTRO = /^([^:()[\]]{2,40}?)\s*(?:\(([^)]*)\))?\s*:\s*([\s\S]*)$/
const RE_DATA = /^(\d{1,2}\/\d{1,2}\/\d{2,4})(?:\s+(?:as\s+|às\s+)?(\d{1,2})[:h](\d{2}))?$/i
const RE_HORA = /^(\d{1,2})[:h](\d{2})$/

/**
 * Lê uma linha de registro.
 * @param {string} raw
 * @param {'d'|'a'|'t'} tipo
 */
export function lerRegistro(raw, tipo) {
  raw = sp(raw)
  const e = novoRegistro(tipo, { txt: raw })
  let resto = raw

  const m = RE_REGISTRO.exec(raw)
  const cat = m && CAT[tipo].find((c) => norm(c) === norm(m[1]))
  if (cat) {
    e.cat = cat
    resto = m[3]
    const projetos = []
    for (const t of (m[2] || '').split(',').map((x) => x.trim())) {
      const dm = RE_DATA.exec(t)
      const hm = RE_HORA.exec(t)
      if (dm && !e.data && brParaIso(dm[1])) {
        e.data = brParaIso(dm[1])
        if (dm[2]) e.hora = pad(dm[2]) + ':' + dm[3]
      } else if (hm && !e.hora) e.hora = pad(hm[1]) + ':' + hm[2]
      else if (t) projetos.push(t)
    }
    e.proj = projetos.join(', ')
  }

  // [status] no fim: só é tirado do texto se todas as palavras forem reconhecidas.
  const g = /\s*\[([^\]]+)\]$/.exec(resto)
  if (g && tipo !== 'd') {
    const partes = g[1].split(',').map((x) => x.trim())
    const achado = {}
    const ok = partes.every((t) => {
      const n = norm(t)
      if (tipo === 'a') {
        const gv = GRAV.find((x) => norm(x) === n)
        const sv = SIT.find((x) => norm(x) === n)
        if (gv && !achado.grav) return (achado.grav = gv)
        if (sv && !achado.sit) return (achado.sit = sv)
        return false
      }
      if (achado.stx || !(FEITO.includes(n) || PEND.includes(n))) return false
      achado.stx = t
      achado.feito = FEITO.includes(n)
      return true
    })
    if (ok) {
      Object.assign(e, achado)
      resto = resto.slice(0, g.index)
    }
  }
  e.txt = resto.trim()
  return e
}

/** Palavra de status da tarefa, mantendo a que veio da planilha quando ainda vale. */
function statusTarefa(e) {
  if (e.stx && FEITO.includes(norm(e.stx)) === !!e.feito) return e.stx
  if (e.feito) return 'Feito'
  return e.stx ? 'Pendente' : ''
}

/**
 * Escreve o registro de volta numa linha. Para linhas no formato, escrever(lerRegistro(linha)) === linha.
 * @returns {string}
 */
export function escrever(e) {
  const quando = e.data ? fmtData(e.data) + (e.hora ? ' ' + e.hora : '') : e.hora || ''
  const par = [e.proj, quando].filter(Boolean)
  const txt = sp(e.txt)
  let s = !e.cat && !par.length ? txt : (e.cat || 'Outro') + (par.length ? ' (' + par.join(', ') + ')' : '') + ':' + (txt ? ' ' + txt : '')
  const st = e.tipo === 'a' ? [e.grav, e.sit].filter(Boolean).join(', ') : e.tipo === 't' ? statusTarefa(e) : ''
  if (st) s += (s ? ' ' : '') + '[' + st + ']'
  return s
}

/** Lê todas as células de registro de uma pessoa. */
export function lerCelulas(celulas) {
  return TIPOS.flatMap((t) => linhasDaCelula(celulas?.[COL[t]]).map((x) => lerRegistro(x, t)))
}
