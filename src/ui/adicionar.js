import { $, h } from './dom.js'
import { toast } from './toast.js'
import { app, salvar, importarPessoas, gerarCSV, mesmaPessoa, apagarTudo, areasDe } from '../estado.js'
import { lerCSV, lerPlanilha, linhasDoXLSX } from '../planilha.js'
import { CAMPOS, INFO } from '../colunas.js'
import { hoje } from '../registros.js'
import { arrumaNome, arrumaArea, sp, plural, uid } from '../texto.js'

let aoMudar = () => {}

export function configurarAdicionar(opcoes) {
  aoMudar = opcoes.aoMudar

  $('#arquivo').addEventListener('change', (e) => {
    lerArquivo(e.target.files[0])
    e.target.value = ''
  })

  const drop = $('#drop')
  drop.addEventListener('dragover', (e) => {
    e.preventDefault()
    drop.classList.add('over')
  })
  drop.addEventListener('dragleave', () => drop.classList.remove('over'))
  drop.addEventListener('drop', (e) => {
    e.preventDefault()
    drop.classList.remove('over')
    lerArquivo(e.dataTransfer.files[0])
  })
  // Arquivo solto fora da área não deve abrir no navegador.
  window.addEventListener('dragover', (e) => e.preventDefault())
  window.addEventListener('drop', (e) => e.preventDefault())

  $('#novoMembro').addEventListener('submit', adicionarPessoa)
  $('#baixar').addEventListener('click', baixar)
  $('#copiar').addEventListener('click', copiar)
  $('#limpar').addEventListener('click', limpar)
}

/** Aviso de lista de exemplo e sugestões de área. */
export function atualizarAdicionar() {
  const ex = app.state.fonte === 'exemplo'
  $('#avisoEx').hidden = !ex
  $('#avisoEx').textContent = 'Você está vendo membros de exemplo. Ao enviar a planilha do CITi ou adicionar a primeira pessoa, eles saem da lista.'
  $('#modo').hidden = ex
  $('#areasList').replaceChildren(...areasDe(app.state.pessoas).map((a) => h('option', { value: a })))
}

function erro(msg) {
  $('#status').replaceChildren(h('span', { class: 'erro' }, msg))
  $('#mapa').replaceChildren()
}

async function lerArquivo(f) {
  if (!f) return
  $('#status').textContent = 'Lendo ' + f.name + '…'
  try {
    let linhas
    if (/\.csv$/i.test(f.name)) linhas = lerCSV(await f.text())
    else if (/\.xlsx?$/i.test(f.name)) {
      // O leitor de Excel só é carregado quando alguém envia um .xlsx ou .xls.
      const XLSX = await import('xlsx')
      linhas = linhasDoXLSX(XLSX, await f.arrayBuffer())
    } else return erro('Envie um arquivo .xlsx, .xls ou .csv.')
    importar(linhas, f.name)
  } catch (err) {
    erro('Erro ao ler a planilha: ' + (err?.message || 'arquivo inválido') + '. Tente salvar como .csv e enviar de novo.')
  }
}

function importar(linhas, nome) {
  const r = lerPlanilha(linhas)
  if (r.erro) return erro(r.erro)
  const substituir = document.querySelector('input[name=modo]:checked')?.value === 'sub'
  const { novos, atualizados, substituiu } = importarPessoas(app.state, r.pessoas, substituir)
  const ok = salvar()
  $('#status').textContent =
    nome +
    ': ' +
    (substituiu
      ? plural(novos, 'pessoa carregada', 'pessoas carregadas') + '.'
      : plural(novos, 'pessoa nova', 'pessoas novas') + ' e ' + plural(atualizados, 'atualizada', 'atualizadas') + '.')
  mostrarMapa(r)
  aoMudar()
  toast(ok ? 'Lista de membros atualizada.' : 'Lista atualizada só até fechar a página: este navegador não deixa guardar dados.')
}

/** Mostra "coluna da planilha → campo". */
function mostrarMapa(r) {
  const m = $('#mapa')
  m.replaceChildren(h('p', { class: 'note maps-t' }, 'Como as colunas foram lidas:'))
  r.cab.forEach((cn, i) => {
    if (!cn) return
    const f = CAMPOS.find((f) => r.mapa[f.k] === i)
    m.append(h('span', { class: 'mp' + (f ? '' : ' out') }, cn + ' ', h('i', { 'aria-label': 'vira' }, '→'), ' ' + (f ? f.rot : 'outros dados')))
  })
}

function adicionarPessoa(ev) {
  ev.preventDefault()
  const er = $('#nmErro')
  const p = { id: uid(), nome: arrumaNome($('#nmNome').value), extras: {}, reg: [] }
  for (const k of INFO) p[k] = ''
  p.cargo = sp($('#nmCargo').value)
  p.area = arrumaArea($('#nmArea').value)
  p.email = sp($('#nmEmail').value)
  if (!p.nome) {
    er.textContent = 'Informe o nome da pessoa.'
    $('#nmNome').focus()
    return
  }
  if (app.state.fonte === 'exemplo') app.state = { fonte: 'planilha', pessoas: [] }
  else if (app.state.pessoas.some((x) => mesmaPessoa(x, p))) {
    er.textContent = 'Já existe alguém com esse ' + (p.email ? 'e-mail' : 'nome') + ' na lista.'
    return
  }
  er.textContent = ''
  app.state.pessoas.push(p)
  const ok = salvar()
  ev.target.reset()
  aoMudar()
  toast(ok ? p.nome + ' entrou na lista.' : p.nome + ' entrou na lista, mas este navegador não deixa guardar dados.')
}

function baixar() {
  const nome = 'membros-citi-' + hoje() + '.csv'
  try {
    // BOM no começo para o Excel abrir com acentos certos.
    const url = URL.createObjectURL(new Blob(['﻿' + gerarCSV(app.state.pessoas)], { type: 'text/csv;charset=utf-8' }))
    const a = h('a', { href: url, download: nome })
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    $('#expMsg').textContent = 'Baixando ' + nome + '. Se o download não começar, use “Copiar como CSV” e cole numa planilha nova.'
  } catch {
    $('#expMsg').textContent = 'Não deu para baixar aqui. Use “Copiar como CSV” e cole numa planilha nova.'
  }
}

async function copiar() {
  try {
    await navigator.clipboard.writeText(gerarCSV(app.state.pessoas))
    $('#expMsg').textContent = 'CSV copiado. Cole num editor de texto e salve como .csv, ou cole direto numa planilha.'
  } catch {
    $('#expMsg').textContent = 'O navegador bloqueou a cópia. Tente “Baixar planilha atualizada”.'
  }
}

let confLimpar = false
let timerLimpar = 0
function limpar(e) {
  const btn = e.currentTarget
  if (!confLimpar) {
    confLimpar = true
    btn.textContent = 'Confirmar: apagar tudo e voltar ao exemplo'
    clearTimeout(timerLimpar)
    timerLimpar = setTimeout(() => {
      confLimpar = false
      btn.textContent = 'Apagar dados deste navegador'
    }, 5000)
    return
  }
  clearTimeout(timerLimpar)
  confLimpar = false
  btn.textContent = 'Apagar dados deste navegador'
  apagarTudo()
  $('#status').textContent = ''
  $('#mapa').replaceChildren()
  aoMudar()
  $('#expMsg').textContent = 'Dados apagados deste navegador. A lista voltou para o exemplo.'
}
