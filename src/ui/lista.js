import { $, h } from './dom.js'
import { app, doTipo, abertos, pendentes, atrasadas, areasDe, ordemT } from '../estado.js'
import { diasAte, MES } from '../registros.js'
import { norm, plural, iniciais } from '../texto.js'

/** Cores das áreas, uma por área em ordem alfabética: [fundo claro, texto escuro, tom do meio]. */
const AREA_COR = [
  ['#F7DFEA', '#8E2A5A', '#E3A2BF'], // rosa
  ['#EFE4F6', '#5B3478', '#C7A9DD'], // lilás
  ['#FCE6D6', '#94480F', '#EFB98E'], // pêssego
  ['#F3E0EE', '#7A3E6A', '#D7A5C8'], // malva
  ['#F9E0E4', '#9B2C3A', '#E8A3AE'], // framboesa
  ['#E8E3F5', '#4E3A7A', '#B9ACDD'], // violeta
]

export function corArea(area) {
  const i = areasDe(app.state.pessoas).indexOf(area)
  return AREA_COR[(i < 0 ? AREA_COR.length - 1 : i) % AREA_COR.length]
}

export function avatar(p, grande = false) {
  const [bg, fg, meio] = corArea(p.area)
  return h(
    'span',
    { class: 'av' + (grande ? ' big' : ''), 'aria-hidden': 'true', style: `background:radial-gradient(circle at 32% 28%,#fff 0,${bg} 50%,${meio} 100%);color:${fg}` },
    iniciais(p.nome),
  )
}

let aoAbrir = () => {}

/** Liga busca, filtros e a caixa "Ocultar pontos de atenção". */
export function configurarLista(opcoes) {
  aoAbrir = opcoes.aoAbrir
  $('#busca').addEventListener('input', desenharLista)
  $('#filtro').addEventListener('change', desenharLista)
  $('#mostrar').addEventListener('change', desenharLista)
  $('#ocultar').addEventListener('change', (e) => opcoes.aoOcultar(e.target.checked))
}

function desenharFiltros(areas) {
  const fv = $('#filtro').value
  $('#filtro').replaceChildren(h('option', { value: '' }, 'Todas'), ...areas.map((a) => h('option', { value: a, selected: a === fv }, a)))
  const mv = $('#mostrar').value
  const opcoes = [
    ['', 'Todos'],
    ['d', 'Com destaques'],
    ...(app.ocultar ? [] : [['a', 'Com atenção em aberto']]),
    ['t', 'Com tarefas pendentes'],
    ['x', 'Com algo atrasado'],
  ]
  $('#mostrar').replaceChildren(...opcoes.map(([v, l]) => h('option', { value: v, selected: v === mv }, l)))
  $('#ocultar').checked = app.ocultar
}

function desenharNumeros(P, areas) {
  const nd = P.reduce((n, p) => n + doTipo(p, 'd').length, 0)
  const ab = P.flatMap(abertos)
  const alta = ab.filter((e) => e.grav === 'Alta').length
  const pe = P.flatMap(pendentes).length
  const at = P.flatMap((p) => atrasadas(p)).length
  const st = [
    ['', 'Pessoas', P.length, areas.length ? plural(areas.length, 'área', 'áreas') : ''],
    ['d', 'Destaques', nd, 'registrados'],
    ...(app.ocultar ? [] : [['a', 'Atenção em aberto', ab.length, alta ? alta + ' de gravidade alta' : 'nenhum grave']]),
    ['t', 'Pendências', pe, at ? plural(at, 'atrasada', 'atrasadas') : 'nada atrasado'],
  ]
  $('#stats').className = 'stats n' + st.length
  $('#stats').replaceChildren(...st.map(([c, l, n, s]) => h('div', { class: 'stat ' + c }, h('b', {}, n), h('span', {}, l), s ? h('small', {}, s) : null)))
}

/** Tarefas pendentes com data até 7 dias à frente, incluindo as atrasadas, por data e hora. */
export function proximos7Dias(P, agora = new Date()) {
  return P.flatMap((p) => pendentes(p).filter((e) => e.data && diasAte(e.data, agora) <= 7).map((e) => ({ p, e }))).sort((x, y) =>
    ordemT(x.e).localeCompare(ordemT(y.e)),
  )
}

const MAX_AGENDA = 8

function desenharAgenda(P) {
  const ag = proximos7Dias(P)
  const box = $('#agenda')
  box.replaceChildren()
  if (!ag.length) box.append(h('p', { class: 'empty' }, 'Nada marcado para os próximos 7 dias.'))
  for (const { p, e } of ag.slice(0, MAX_AGENDA)) {
    const d = diasAte(e.data)
    const [, mes, dia] = e.data.split('-')
    const quando = d < 0 ? 'atrasada' : d === 0 ? 'hoje' : ''
    box.append(
      h(
        'button',
        { type: 'button', class: 'ag', onclick: () => aoAbrir(p) },
        h('span', { class: 'dia' + (d < 0 ? ' late' : d === 0 ? ' hoje' : '') }, h('b', {}, dia), h('span', {}, MES[+mes - 1])),
        h('span', {}, h('strong', {}, e.txt || e.cat || 'Tarefa'), h('small', {}, [p.nome, e.cat, quando, e.hora].filter(Boolean).join(' · '))),
      ),
    )
  }
  if (ag.length > MAX_AGENDA) box.append(h('p', { class: 'note' }, 'e mais ' + (ag.length - MAX_AGENDA) + ' nos perfis.'))
}

function filtrar(P) {
  const q = norm($('#busca').value)
  const a = $('#filtro').value
  const mo = $('#mostrar').value
  return P.filter(
    (p) =>
      (!q || norm(p.nome).includes(q)) &&
      (!a || p.area === a) &&
      (mo !== 'd' || doTipo(p, 'd').length) &&
      (mo !== 'a' || abertos(p).length) &&
      (mo !== 't' || pendentes(p).length) &&
      (mo !== 'x' || atrasadas(p).length),
  )
}

function card(p) {
  const [bg, fg] = corArea(p.area)
  const d = doTipo(p, 'd').length
  const ao = abertos(p)
  const pn = pendentes(p).length
  const lt = atrasadas(p).length
  return h(
    'button',
    { type: 'button', class: 'card', 'data-id': p.id, style: `background:linear-gradient(180deg,${bg} 0,#FFFAFC 70%)`, onclick: () => aoAbrir(p) },
    avatar(p),
    h(
      'span',
      {},
      h('b', {}, p.nome),
      h('span', { class: 'cg' }, p.cargo || 'Sem cargo'),
      h(
        'span',
        { class: 'pills' },
        h('span', { class: 'pill', style: `background:#fff;color:${fg}` }, p.area || 'Sem área'),
        d ? h('span', { class: 'pill d' }, plural(d, 'destaque', 'destaques')) : null,
        !app.ocultar && ao.length
          ? h('span', { class: 'pill ' + (ao.some((e) => e.grav === 'Alta') ? 'c' : 'a') }, plural(ao.length, 'ponto de atenção', 'pontos de atenção'))
          : null,
        lt ? h('span', { class: 'pill x' }, plural(lt, 'atrasada', 'atrasadas')) : pn ? h('span', { class: 'pill t' }, plural(pn, 'pendente', 'pendentes')) : null,
      ),
    ),
  )
}

/** Redesenha filtros, números e cards. */
export function desenharLista() {
  const P = app.state.pessoas
  const areas = areasDe(P)
  desenharFiltros(areas)
  if (app.ocultar && $('#mostrar').value === 'a') $('#mostrar').value = ''
  $('#fonteInfo').textContent = app.state.fonte === 'exemplo' ? 'Membros de exemplo, com dados fictícios' : ''
  $('#avisoSalvar').hidden = app.podeSalvar
  desenharNumeros(P, areas)
  desenharAgenda(P)

  const vis = filtrar(P)
  $('#contagem').textContent = 'mostrando ' + vis.length + ' de ' + P.length
  const cs = $('#cards')
  cs.replaceChildren(...vis.map(card))
  if (!vis.length) cs.append(h('p', { class: 'empty' }, P.length ? 'Ninguém encontrado com esses filtros.' : 'Nenhuma pessoa na lista ainda.'))
}
