import { $, h, icone } from './dom.js'
import { avatar } from './lista.js'
import { toast } from './toast.js'
import { app, salvar, setOcultar, doTipo, pendentes, atrasadas, atrasada, ordemT } from '../estado.js'
import { CAMPOS, INFO } from '../colunas.js'
import { CAT, GRAV, SIT, fmtData, hoje, novoRegistro, prazo } from '../registros.js'
import { plural, sp } from '../texto.js'

let atual = null
let formAberto = { d: false, a: false, t: false }
let aoFechar = () => {}
let confRem = false
let timerRem = 0

export const perfilAberto = () => atual

export function configurarPerfil(opcoes) {
  aoFechar = opcoes.aoFechar
  $('#voltar').addEventListener('click', fecharPerfil)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && atual && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) fecharPerfil()
  })
  $('#remMembro').addEventListener('click', removerMembro)
}

export function abrirPerfil(p) {
  atual = p
  formAberto = { d: false, a: false, t: false }
  resetRemover()
  renderPerfil()
  $('#lista').hidden = true
  $('#adicionar').hidden = true
  $('#perfil').hidden = false
  window.scrollTo({ top: $('#perfil').offsetTop - 12 })
  $('#voltar').focus({ preventScroll: true })
}

export function fecharPerfil() {
  const p = atual
  atual = null
  $('#perfil').hidden = true
  $('#lista').hidden = false
  $('#adicionar').hidden = false
  aoFechar()
  const card = p && [...$('#cards').children].find((c) => c.dataset.id === p.id)
  if (card) card.focus()
}

function resetRemover() {
  confRem = false
  clearTimeout(timerRem)
  $('#remMembro').textContent = 'Remover membro'
}

/** Remover membro pede dois cliques; o segundo precisa vir em até 5 segundos. */
function removerMembro() {
  if (!atual) return
  if (!confRem) {
    confRem = true
    $('#remMembro').textContent = 'Confirmar: remover ' + atual.nome
    clearTimeout(timerRem)
    timerRem = setTimeout(resetRemover, 5000)
    return
  }
  resetRemover()
  const p = atual
  const lista = app.state.pessoas
  const i = lista.indexOf(p)
  if (i >= 0) lista.splice(i, 1)
  salvar()
  fecharPerfil()
  toast(p.nome + ' saiu da lista.', () => {
    app.state.pessoas.splice(Math.min(i, app.state.pessoas.length), 0, p)
    salvar()
    aoFechar()
  })
}

/** Redesenha o perfil aberto e devolve o foco para o seletor dado. */
export function renderPerfil(foco) {
  const p = atual
  if (!p) return
  const d = $('#perfilConteudo')
  d.replaceChildren(
    h(
      'div',
      { class: 'phead' },
      avatar(p, true),
      h('div', {}, h('h2', { id: 'pnome' }, p.nome), h('p', {}, [p.cargo, p.area].filter(Boolean).join(' · ') || 'Sem cargo e área')),
    ),
    h('div', { class: 'pgrid' }, painelReg(p, 'd'), painelReg(p, 'a')),
    painelExtra(p),
    tabelaDados(p),
  )
  if (foco) d.querySelector(foco)?.focus()
}

/** "A fazer" em largura total, com as colunas Pendentes e Feitas. */
function painelExtra(p) {
  const t = 't'
  const box = h('section', { class: 'box k-t wide', 'aria-labelledby': 'pht' })
  const bd = h('div', { class: 'bd' })
  const pend = pendentes(p).sort((x, y) => ordemT(x).localeCompare(ordemT(y)))
  const feitas = doTipo(p, t)
    .filter((e) => e.feito)
    .sort((x, y) => ordemT(y).localeCompare(ordemT(x)))
  const lt = atrasadas(p).length
  const resumo = [plural(pend.length, 'pendente', 'pendentes'), lt ? plural(lt, 'atrasada', 'atrasadas') : '', plural(feitas.length, 'feita', 'feitas')]
    .filter(Boolean)
    .join(' · ')
  box.append(cabecalho(t, 'A fazer', resumo, 'Nova tarefa'))
  if (formAberto[t]) bd.append(formulario(p, t))
  const coluna = (titulo, arr, vazio) =>
    h(
      'div',
      {},
      h('h4', {}, h('span', {}, titulo), h('span', {}, String(arr.length))),
      arr.length ? arr.map((e) => tarefa(p, e)) : h('p', { class: 'hint' }, vazio),
    )
  bd.append(
    h(
      'div',
      { class: 'tcols' },
      coluna('Pendentes', pend, 'Nada pendente. Use “Nova tarefa” para entregas, reuniões e afazeres.'),
      coluna('Feitas', feitas, 'Nada concluído ainda.'),
    ),
  )
  box.append(bd)
  return box
}

function tarefa(p, e) {
  const pz = prazo(e)
  const late = atrasada(e)
  return h(
    'div',
    { class: 'task' + (e.feito ? ' done' : late ? ' late' : '') },
    h('input', {
      type: 'checkbox',
      id: 'ck' + e.id,
      checked: e.feito,
      onchange: (ev) => {
        e.feito = ev.target.checked
        e.stx = e.feito ? 'Feito' : 'Pendente'
        salvar()
        renderPerfil('#ck' + e.id)
        toast(e.feito ? 'Marcada como feita.' : 'Voltou para pendentes.')
      },
    }),
    h(
      'div',
      {},
      h('label', { for: 'ck' + e.id }, e.txt || '(sem descrição)'),
      h(
        'div',
        { class: 'mt' },
        h('span', {}, e.cat || 'Tarefa'),
        e.proj ? h('span', {}, '· ' + e.proj) : null,
        pz ? h('span', { class: 'pill ' + pz.c }, pz.txt) : null,
        h('button', { type: 'button', class: 'link', 'aria-label': 'Remover tarefa: ' + e.txt, onclick: () => removerRegistro(p, e) }, 'Remover'),
      ),
    ),
  )
}

function tabelaDados(p) {
  const tabela = h('table', { class: 'dados' })
  for (const f of CAMPOS) {
    if (!INFO.includes(f.k) || !p[f.k]) continue
    let v = p[f.k]
    if (f.k === 'linkedin' && /^https?:\/\//i.test(v)) v = h('a', { href: v, rel: 'noopener noreferrer', target: '_blank' }, v)
    else if (f.k === 'email') v = h('a', { href: 'mailto:' + v }, v)
    tabela.append(h('tr', {}, h('th', { scope: 'row' }, f.rot), h('td', {}, v)))
  }
  for (const [k, v] of Object.entries(p.extras || {})) tabela.append(h('tr', {}, h('th', { scope: 'row' }, k), h('td', {}, v)))
  return h(
    'section',
    { class: 'box plain', 'aria-labelledby': 'tdados' },
    h('h3', { id: 'tdados' }, 'Dados da planilha'),
    tabela.rows.length ? tabela : h('p', { class: 'hint' }, 'Só o nome foi informado.'),
  )
}

/** Faixa colorida do topo de cada painel, com título, resumo e botão de adicionar. */
export function cabecalho(t, titulo, resumo, rotuloAdd) {
  return h(
    'div',
    { class: 'band' },
    h('div', {}, h('h3', { id: 'ph' + t, tabindex: -1 }, icone(t), titulo), resumo ? h('small', {}, resumo) : null),
    h(
      'button',
      {
        type: 'button',
        class: 'btn sm',
        id: 'add' + t,
        'aria-expanded': String(formAberto[t]),
        onclick: () => {
          formAberto[t] = !formAberto[t]
          renderPerfil(formAberto[t] ? '#tx' + t : '#add' + t)
        },
      },
      formAberto[t] ? 'Cancelar' : rotuloAdd,
    ),
  )
}

function painelReg(p, t) {
  const isA = t === 'a'
  const box = h('section', { class: 'box k-' + t, 'aria-labelledby': 'ph' + t })
  const bd = h('div', { class: 'bd' })

  if (isA && app.ocultar) {
    box.append(
      h('div', { class: 'band' }, h('h3', { id: 'ph' + t, tabindex: -1 }, icone('a'), 'Pontos de atenção')),
      h(
        'div',
        { class: 'bd' },
        h('p', { class: 'hint' }, 'Ocultos enquanto “Ocultar pontos de atenção” estiver marcado na lista.'),
        h(
          'button',
          {
            type: 'button',
            class: 'btn sm',
            onclick: () => {
              setOcultar(false)
              renderPerfil('#ph' + t)
            },
          },
          'Mostrar pontos de atenção',
        ),
      ),
    )
    return box
  }

  // Atenção: resolvidos vão para o fim; dentro de cada grupo, mais recentes primeiro.
  const lista = doTipo(p, t).sort((x, y) => (isA ? (x.sit === 'Resolvido') - (y.sit === 'Resolvido') : 0) || (y.data || '').localeCompare(x.data || ''))
  let resumo = lista.length ? plural(lista.length, 'registro', 'registros') : ''
  if (isA && lista.length) {
    const ab = lista.filter((e) => e.sit !== 'Resolvido').length
    resumo = ab + ' em aberto · ' + plural(lista.length - ab, 'resolvido', 'resolvidos')
  }
  box.append(cabecalho(t, isA ? 'Pontos de atenção' : 'Destaques', resumo, isA ? 'Registrar' : 'Adicionar destaque'))

  if (!lista.length && !formAberto[t])
    bd.append(
      h(
        'p',
        { class: 'hint' },
        isA
          ? 'Nada registrado. Use para atrasos, problemas em projeto ou o que o time deve acompanhar de perto.'
          : 'Nada registrado ainda. Use para atuação em projetos, pontos fortes e entregas que merecem ser lembradas.',
      ),
    )
  if (formAberto[t]) bd.append(formulario(p, t))

  for (const e of lista) {
    const cls = 'ent' + (isA && e.sit === 'Resolvido' ? ' done' : isA && e.grav === 'Alta' ? ' alta' : '')
    const ctl = h('div', { class: 'ctl' })
    if (isA) {
      if (e.grav) ctl.append(h('span', { class: 'pill ' + (e.grav === 'Alta' ? 'c' : 'a') }, 'Gravidade ' + e.grav.toLowerCase()))
      ctl.append(
        h(
          'select',
          {
            id: 'sit' + e.id,
            'aria-label': 'Situação',
            onchange: (ev) => {
              e.sit = ev.target.value
              salvar()
              renderPerfil('#sit' + e.id)
            },
          },
          ...(e.sit ? [] : [h('option', { value: '', selected: true }, 'Situação?')]),
          ...SIT.map((x) => h('option', { value: x, selected: x === e.sit }, x)),
        ),
      )
    }
    ctl.append(h('button', { type: 'button', class: 'link', onclick: () => removerRegistro(p, e) }, 'Remover'))
    bd.append(
      h(
        'article',
        { class: cls },
        h(
          'div',
          { class: 'mt' },
          h('b', {}, e.cat || 'Sem categoria'),
          e.proj ? h('span', {}, '· ' + e.proj) : null,
          e.data ? h('span', {}, '· ' + fmtData(e.data)) : null,
        ),
        h('p', {}, e.txt),
        ctl,
      ),
    )
  }
  box.append(bd)
  return box
}

/** Formulário de destaque (d), ponto de atenção (a) ou tarefa (t). */
export function formulario(p, t) {
  const isA = t === 'a'
  const isT = t === 't'
  const projetos = [...new Set([...String(p.projetos || '').split(/[,;|\n]/), ...p.reg.map((e) => e.proj)].map((x) => x.trim()).filter(Boolean))]
  const f = h(
    'form',
    { class: 'add', novalidate: true },
    h(
      'div',
      { class: 'fgrid' },
      h(
        'div',
        { class: 'full' },
        h('label', { class: 'f', for: 'tx' + t }, isT ? 'O que precisa ser feito' : isA ? 'O que aconteceu' : 'O que a pessoa fez'),
        h('textarea', {
          id: 'tx' + t,
          name: 'txt',
          placeholder: isT
            ? 'Ex.: entregar o protótipo para o cliente'
            : isA
              ? 'Ex.: entregou a tela de pagamento 4 dias depois do combinado'
              : 'Ex.: conduziu as reuniões com o cliente e fechou o escopo antes do prazo',
        }),
      ),
      h(
        'div',
        {},
        h('label', { class: 'f', for: 'cat' + t }, isT ? 'Tipo' : 'Categoria'),
        h('select', { id: 'cat' + t, name: 'cat' }, ...CAT[t].map((c) => h('option', { value: c }, c))),
      ),
      h('div', {}, h('label', { class: 'f', for: 'dt' + t }, isT ? 'Prazo ou dia' : 'Data'), h('input', { type: 'date', id: 'dt' + t, name: 'data', value: isT ? '' : hoje() })),
      isT ? h('div', {}, h('label', { class: 'f', for: 'hr' + t }, 'Horário (opcional)'), h('input', { type: 'time', id: 'hr' + t, name: 'hora' })) : null,
      h(
        'div',
        { class: isT ? '' : 'full' },
        h('label', { class: 'f', for: 'pj' + t }, 'Projeto (opcional)'),
        h('input', { type: 'text', id: 'pj' + t, name: 'proj', list: 'pl' + t, autocomplete: 'off' }),
        h('datalist', { id: 'pl' + t }, ...projetos.map((x) => h('option', { value: x }))),
      ),
      isA
        ? h(
            'div',
            {},
            h('label', { class: 'f', for: 'gv' + t }, 'Gravidade'),
            h('select', { id: 'gv' + t, name: 'grav' }, ...GRAV.map((x) => h('option', { value: x, selected: x === 'Média' }, x))),
          )
        : null,
      isA
        ? h('div', {}, h('label', { class: 'f', for: 'st' + t }, 'Situação'), h('select', { id: 'st' + t, name: 'sit' }, ...SIT.map((x) => h('option', { value: x }, x))))
        : null,
    ),
    h('p', { class: 'fe', 'aria-live': 'polite' }),
    h('button', { type: 'submit', class: 'btn pri sm' }, isT ? 'Salvar tarefa' : isA ? 'Salvar ponto de atenção' : 'Salvar destaque'),
  )

  f.addEventListener('submit', (ev) => {
    ev.preventDefault()
    const v = Object.fromEntries(new FormData(f))
    if (!sp(v.txt)) {
      f.querySelector('.fe').textContent = 'Escreva uma descrição antes de salvar.'
      f.querySelector('textarea').focus()
      return
    }
    const e = novoRegistro(t, {
      cat: v.cat,
      proj: sp(v.proj),
      data: v.data || '',
      hora: v.hora || '',
      txt: sp(v.txt),
      grav: isA ? v.grav : '',
      sit: isA ? v.sit : '',
      stx: isT ? 'Pendente' : '',
    })
    p.reg.push(e)
    const ok = salvar()
    formAberto[t] = false
    renderPerfil('#add' + t)
    toast(
      ok
        ? isT
          ? 'Tarefa salva.'
          : isA
            ? 'Ponto de atenção salvo.'
            : 'Destaque salvo.'
        : 'Salvo só até fechar a página: este navegador não deixa guardar dados. Baixe a planilha atualizada.',
    )
  })
  return f
}

export function removerRegistro(p, e) {
  const i = p.reg.indexOf(e)
  if (i < 0) return
  p.reg.splice(i, 1)
  salvar()
  renderPerfil('#ph' + e.tipo)
  toast('Registro removido.', () => {
    p.reg.splice(Math.min(i, p.reg.length), 0, e)
    salvar()
    if (atual === p) renderPerfil('#ph' + e.tipo)
  })
}
