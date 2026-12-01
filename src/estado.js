import { lerPlanilha } from './planilha.js'
import { linhasExemplo } from './exemplo.js'
import { diasAte, escrever, TIPOS, COL } from './registros.js'
import { norm } from './texto.js'
import { INFO, rotulo } from './colunas.js'

/* Estado da página. Tudo fica só neste navegador, no localStorage. */

export const CHAVE = 'citi-perfis:v2'
export const CHAVE_OCULTAR = 'citi-perfis:ocultar'

/* ---------- localStorage, sempre protegido: se o navegador bloquear, a página segue funcionando ---------- */
const armazem = () => {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}
export function lsGet(k) {
  try {
    return armazem()?.getItem(k) ?? null
  } catch {
    return null
  }
}
export function lsSet(k, v) {
  try {
    const s = armazem()
    if (!s) return false
    s.setItem(k, v)
    return true
  } catch {
    return false
  }
}
export function lsDel(k) {
  try {
    armazem()?.removeItem(k)
  } catch {
    /* nada a fazer */
  }
}

/** Estado vivo da página. */
export const app = {
  state: { fonte: 'exemplo', pessoas: [] },
  ocultar: false,
  podeSalvar: true,
  /** chamado depois de cada tentativa de salvar (para mostrar o aviso de navegador bloqueado) */
  aoSalvar: null,
}

export const estadoExemplo = (agora = new Date()) => ({ fonte: 'exemplo', pessoas: lerPlanilha(linhasExemplo(agora)).pessoas })

/** Garante que uma pessoa vinda do localStorage tem todos os campos. */
function arrumaPessoa(p) {
  const q = { ...p, extras: p.extras && typeof p.extras === 'object' ? p.extras : {}, reg: Array.isArray(p.reg) ? p.reg : [] }
  q.nome = String(q.nome ?? '')
  for (const k of INFO) q[k] = String(q[k] ?? '')
  return q
}

export function iniciarEstado() {
  let salvo = null
  try {
    salvo = JSON.parse(lsGet(CHAVE) || 'null')
  } catch {
    salvo = null
  }
  app.state =
    salvo && Array.isArray(salvo.pessoas)
      ? { fonte: salvo.fonte === 'exemplo' ? 'exemplo' : 'planilha', pessoas: salvo.pessoas.map(arrumaPessoa).filter((p) => p.nome) }
      : estadoExemplo()
  app.ocultar = lsGet(CHAVE_OCULTAR) === '1'
  app.podeSalvar = lsSet(CHAVE + ':teste', '1')
  lsDel(CHAVE + ':teste')
}

export function salvar() {
  app.podeSalvar = lsSet(CHAVE, JSON.stringify(app.state))
  app.aoSalvar?.()
  return app.podeSalvar
}

export function setOcultar(v) {
  app.ocultar = !!v
  lsSet(CHAVE_OCULTAR, v ? '1' : '0')
}

/** Apaga tudo deste navegador e volta para o exemplo. */
export function apagarTudo() {
  lsDel(CHAVE)
  app.state = estadoExemplo()
}

/* ---------- consultas ---------- */

export const doTipo = (p, t) => p.reg.filter((e) => e.tipo === t)
export const abertos = (p) => doTipo(p, 'a').filter((e) => e.sit !== 'Resolvido')
export const pendentes = (p) => doTipo(p, 't').filter((e) => !e.feito)
export const atrasada = (e, agora) => !e.feito && !!e.data && diasAte(e.data, agora) < 0
export const atrasadas = (p, agora) => pendentes(p).filter((e) => atrasada(e, agora))
/** Ordena tarefas por data e hora; sem data vai para o fim. */
export const ordemT = (e) => (e.data || '9999') + ' ' + (e.hora || '99:99')

export const areasDe = (pessoas) => [...new Set(pessoas.map((p) => p.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'))

/** Mesma pessoa: pelo e-mail quando os dois têm, senão pelo nome. */
export const mesmaPessoa = (a, b) => (a.email && b.email ? norm(a.email) === norm(b.email) : norm(a.nome) === norm(b.nome))

/* ---------- importar e exportar ---------- */

/**
 * Junta pessoas lidas de uma planilha ao estado.
 * Substituir (ou se a lista ainda é a de exemplo): a lista passa a ser só a da planilha.
 * Somar: quem já existe (mesmo e-mail, ou mesmo nome se não houver e-mail) é atualizado,
 * sem duplicar registros iguais; quem não existe entra no fim.
 * @returns {{ novos: number, atualizados: number, substituiu: boolean }}
 */
export function importarPessoas(state, pessoas, substituir = false) {
  if (substituir || state.fonte === 'exemplo') {
    state.pessoas = pessoas
    state.fonte = 'planilha'
    return { novos: pessoas.length, atualizados: 0, substituiu: true }
  }
  let novos = 0
  let atualizados = 0
  const tocados = new Set()
  for (const np of pessoas) {
    const ex = state.pessoas.find((p) => mesmaPessoa(p, np))
    if (!ex) {
      state.pessoas.push(np)
      novos++
      continue
    }
    if (!tocados.has(ex)) atualizados++
    tocados.add(ex)
    for (const k of INFO) if (np[k]) ex[k] = np[k]
    if (!ex.email && np.email) ex.email = np.email
    Object.assign(ex.extras, np.extras)
    const ja = new Set(ex.reg.map((e) => e.tipo + escrever(e)))
    for (const e of np.reg) {
      const k = e.tipo + escrever(e)
      if (!ja.has(k)) {
        ex.reg.push(e)
        ja.add(k)
      }
    }
  }
  state.fonte = 'planilha'
  return { novos, atualizados, substituiu: false }
}

/**
 * Planilha atualizada em CSV com separador ";" e colunas padronizadas:
 * Nome, E-mail, Área, Cargo, os demais campos preenchidos, Destaques, Pontos de atenção, Tarefas e os outros dados.
 * Pode ser enviada de volta sem perder nada. (O BOM é colocado na hora de baixar.)
 */
export function gerarCSV(pessoas) {
  const fixos = ['nome', 'email', 'area', 'cargo']
  const campos = ['nome', ...INFO].filter((k) => fixos.includes(k) || pessoas.some((p) => p[k]))
  const extras = [...new Set(pessoas.flatMap((p) => Object.keys(p.extras || {})))]
  const cab = [...campos.map(rotulo), ...TIPOS.map((t) => rotulo(COL[t])), ...extras]
  const linhas = pessoas.map((p) => [
    ...campos.map((k) => p[k] || ''),
    ...TIPOS.map((t) =>
      doTipo(p, t)
        .map(escrever)
        .join('\n'),
    ),
    ...extras.map((k) => (p.extras || {})[k] || ''),
  ])
  const q = (v) => (/[;"\n\r]/.test(v) || v !== v.trim() ? '"' + v.replace(/"/g, '""') + '"' : v)
  return [cab, ...linhas].map((l) => l.map((v) => q(String(v))).join(';')).join('\r\n') + '\r\n'
}
