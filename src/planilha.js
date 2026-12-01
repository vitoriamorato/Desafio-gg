import { mapearColunas, INFO } from './colunas.js'
import { arrumaNome, arrumaArea, sp, uid } from './texto.js'
import { lerCelulas } from './registros.js'

const pad = (n) => String(n).padStart(2, '0')

/* ---------- CSV ---------- */

/** Escolhe o separador que mais aparece na primeira linha, contando só fora de aspas. */
function detectarSeparador(txt) {
  const conta = { ';': 0, ',': 0, '\t': 0 }
  let aspas = false
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i]
    if (ch === '"') aspas = !aspas
    else if (!aspas && (ch === '\n' || ch === '\r')) {
      if (conta[';'] + conta[','] + conta['\t'] > 0) break
    } else if (!aspas && ch in conta) conta[ch]++
  }
  return [';', ',', '\t'].reduce((a, b) => (conta[b] > conta[a] ? b : a))
}

/**
 * Lê um CSV e devolve as linhas como listas de células.
 * Detecta ; , ou tab, respeita aspas, aspas duplas ("") e quebras de linha dentro de células, e ignora o BOM.
 * @param {string} txt
 * @returns {string[][]}
 */
export function lerCSV(txt) {
  txt = String(txt ?? '').replace(/^﻿/, '')
  const sep = detectarSeparador(txt)
  const linhas = []
  let lin = []
  let cel = ''
  let aspas = false
  let citada = false // a célula começou com aspas

  const fimCelula = () => {
    lin.push(citada ? cel : cel.replace(/\r$/, ''))
    cel = ''
    citada = false
  }

  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i]
    if (aspas) {
      if (ch === '"' && txt[i + 1] === '"') {
        cel += '"'
        i++
      } else if (ch === '"') aspas = false
      else cel += ch
    } else if (ch === '"' && cel === '') {
      aspas = true
      citada = true
    } else if (ch === sep) fimCelula()
    else if (ch === '\n') {
      fimCelula()
      linhas.push(lin)
      lin = []
    } else if (ch === '\r' && txt[i + 1] === '\n') {
      // o \n seguinte fecha a linha
    } else cel += ch
  }
  if (cel || citada || lin.length) {
    fimCelula()
    linhas.push(lin)
  }
  return linhas
}

/* ---------- XLSX / XLS ---------- */

function textoCelula(XLSX, c) {
  if (!c || c.v == null) return ''
  if (c.t === 'd' && c.v instanceof Date) {
    const d = c.v
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear()
  }
  if (c.t === 'n' && c.z && XLSX.SSF.is_date(c.z)) {
    const d = XLSX.SSF.parse_date_code(c.v)
    if (d) {
      const hora = d.H || d.M ? ' ' + pad(d.H) + ':' + pad(d.M) : ''
      return pad(d.d) + '/' + pad(d.m) + '/' + d.y + hora
    }
  }
  return String(c.w ?? c.v)
}

/**
 * Lê a primeira aba de um .xlsx ou .xls. Datas saem como dd/mm/aaaa.
 * @param {typeof import('xlsx')} XLSX biblioteca SheetJS (carregada só quando precisa)
 * @param {ArrayBuffer|Uint8Array} dados
 * @returns {string[][]}
 */
export function linhasDoXLSX(XLSX, dados) {
  const wb = XLSX.read(new Uint8Array(dados), { type: 'array', cellNF: true })
  const ws = wb.Sheets[wb.SheetNames[0]]
  if (!ws || !ws['!ref']) return []
  const r = XLSX.utils.decode_range(ws['!ref'])
  const linhas = []
  for (let R = r.s.r; R <= r.e.r; R++) {
    const l = []
    for (let C = r.s.c; C <= r.e.c; C++) l.push(textoCelula(XLSX, ws[XLSX.utils.encode_cell({ r: R, c: C })]))
    linhas.push(l)
  }
  return linhas
}

/* ---------- Linhas → pessoas ---------- */

export const CELULAS_REGISTRO = ['destaques', 'atencao', 'tarefas']

/**
 * Transforma as linhas lidas (CSV ou XLSX) em pessoas.
 * @param {string[][]} linhas a primeira linha não vazia é o cabeçalho
 * @returns {{erro: string} | {pessoas: object[], cab: string[], mapa: Record<string, number>}}
 */
export function lerPlanilha(linhas) {
  linhas = (linhas || []).filter((l) => l.some((c) => String(c ?? '').trim()))
  if (!linhas.length) return { erro: 'A planilha está vazia.' }
  if (linhas.length < 2) return { erro: 'A planilha só tem o cabeçalho, sem nenhuma pessoa.' }

  const cab = linhas[0].map((x) => sp(x))
  const { mapa, outras } = mapearColunas(cab)
  if (!('nome' in mapa)) return { erro: 'Não achei a coluna de nome. Renomeie a coluna para “Nome” e tente de novo.' }

  const pessoas = linhas
    .slice(1)
    .map((l) => {
      const v = (k) => (k in mapa ? String(l[mapa[k]] ?? '').trim() : '')
      const p = { id: uid(), nome: arrumaNome(v('nome')), extras: {}, reg: [] }
      for (const k of INFO) p[k] = k === 'area' ? arrumaArea(v(k)) : sp(v(k))
      for (const i of outras) {
        const x = String(l[i] ?? '').trim()
        if (x) p.extras[cab[i]] = x
      }
      p.reg = lerCelulas(Object.fromEntries(CELULAS_REGISTRO.map((k) => [k, v(k)])))
      return p
    })
    .filter((p) => p.nome)

  if (!pessoas.length) return { erro: 'A planilha não tem nenhuma pessoa com nome preenchido.' }
  return { pessoas, cab, mapa }
}
