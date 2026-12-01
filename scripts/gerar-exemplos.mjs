// Gera as duas planilhas fictícias da pasta exemplos/ a partir dos mesmos membros do exemplo da página.
// As duas têm colunas com nomes e ordens diferentes, de propósito.
// Uso: npm run exemplos
import { writeFileSync, mkdirSync } from 'node:fs'
import * as XLSX from 'xlsx'
import { linhasExemplo, CABECALHO_EXEMPLO } from '../src/exemplo.js'

// Data fixa, para os arquivos não mudarem a cada vez que o script roda.
export const DATA_BASE = new Date(2026, 11, 1)

const [, ...linhas] = linhasExemplo(DATA_BASE)
const pessoas = linhas.map((l) => Object.fromEntries(CABECALHO_EXEMPLO.map((c, i) => [c, l[i]])))
const pasta = new URL('../exemplos/', import.meta.url)
mkdirSync(pasta, { recursive: true })

/* ---------- Planilha A: .xlsx, datas de verdade e nomes de coluna "de RH" ---------- */
const CAMISETA = ['M', 'G', 'P', 'G', 'P', 'M', 'M', 'GG']
const colunasA = [
  ['Nome do membro', (p) => p['Nome completo']],
  ['Setor', (p) => p['Área']],
  ['Função', (p) => p.Cargo],
  ['E-mail institucional', (p) => p['E-mail']],
  ['Graduação', (p) => p.Curso],
  ['Data de ingresso', (p) => p['Entrada no CITi']],
  ['Skills', (p) => p.Habilidades],
  ['Projetos atuais', (p) => p.Projetos],
  ['Pontos fortes', (p) => p.Destaques],
  ['Atrasos em projetos', (p) => p['Pontos de atenção']],
  ['Compromissos', (p) => p.Tarefas],
  ['Camiseta', (p, i) => CAMISETA[i]],
]
const aoa = [colunasA.map(([c]) => c), ...pessoas.map((p, i) => colunasA.map(([, f]) => f(p, i) ?? ''))]
const ws = XLSX.utils.aoa_to_sheet(aoa)
// "Data de ingresso" vira célula de data do Excel (número com formato de data).
const colData = colunasA.findIndex(([c]) => c === 'Data de ingresso')
for (let r = 1; r < aoa.length; r++) {
  const ref = XLSX.utils.encode_cell({ r, c: colData })
  const [d, m, y] = String(aoa[r][colData]).split('/').map(Number)
  const serial = (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5
  ws[ref] = { t: 'n', v: serial, z: 'dd/mm/yyyy' }
}
ws['!cols'] = colunasA.map(([c]) => ({ wch: Math.max(14, c.length + 2) }))
const wb = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(wb, ws, 'Membros')
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Esta aba é ignorada: só a primeira é lida.']]), 'Notas')
writeFileSync(new URL('planilha-a.xlsx', pasta), XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }))

/* ---------- Planilha B: .csv com vírgula, BOM, nomes em CAIXA ALTA e uma linha vazia ---------- */
const NOMES_B = ['ANA BEATRIZ LIMA', 'bruno carvalho', '  Camila   Torres ', 'DIEGO NASCIMENTO', 'eduarda freitas', 'Felipe Andrade', 'GABRIELA ROCHA', 'henrique souza']
const OBS = ['', 'Prefere reuniões pela manhã', '', 'Em período de provas até dia 10', '', '', 'Mentora dos trainees', '']
const colunasB = [
  ['Pessoa', (p, i) => NOMES_B[i]],
  ['A fazer', (p) => p.Tarefas],
  ['Área', (p, i) => (i % 2 ? p['Área'].toUpperCase() : p['Área'].toLowerCase())],
  ['Cargo', (p) => p.Cargo],
  ['Email', (p) => p['E-mail']],
  ['Curso', (p) => p.Curso],
  ['Desde', (p) => p['Entrada no CITi']],
  ['Habilidades', (p) => p.Habilidades],
  ['Projeto', (p) => p.Projetos],
  ['Destaques', (p) => p.Destaques],
  ['Pontos de atenção', (p) => p['Pontos de atenção']],
  ['Observações', (p, i) => OBS[i]],
]
const q = (v) => (/[,"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v)
const linhaCSV = (arr) => arr.map((v) => q(String(v ?? ''))).join(',')
const csv = [linhaCSV(colunasB.map(([c]) => c))]
pessoas.forEach((p, i) => {
  csv.push(linhaCSV(colunasB.map(([, f]) => f(p, i))))
  if (i === 2) csv.push(',,,,,,,,,,,') // linha vazia no meio, que deve ser ignorada
})
writeFileSync(new URL('planilha-b.csv', pasta), '﻿' + csv.join('\r\n') + '\r\n')

console.log('Gerados exemplos/planilha-a.xlsx e exemplos/planilha-b.csv')
