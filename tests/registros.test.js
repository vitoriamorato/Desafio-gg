import { describe, it, expect } from 'vitest'
import { lerRegistro, escrever, linhasDaCelula, prazo, diasAte, brParaIso, fmtData, lerCelulas } from '../src/registros.js'

describe('lerRegistro', () => {
  it('lê destaque com projeto e data', () => {
    const e = lerRegistro('Atuação em projeto (Site da Feira, 14/10/2026): conduziu as reuniões com o cliente', 'd')
    expect(e).toMatchObject({ tipo: 'd', cat: 'Atuação em projeto', proj: 'Site da Feira', data: '2026-10-14', hora: '', txt: 'conduziu as reuniões com o cliente' })
  })

  it('lê ponto de atenção com gravidade e situação', () => {
    const e = lerRegistro('Atraso (App de Eventos, 18/11/2026): entregou 4 dias depois do combinado [Média, Acompanhando]', 'a')
    expect(e).toMatchObject({ cat: 'Atraso', proj: 'App de Eventos', data: '2026-11-18', grav: 'Média', sit: 'Acompanhando', txt: 'entregou 4 dias depois do combinado' })
  })

  it('lê tarefa com hora e status', () => {
    const e = lerRegistro('Reunião (App de Eventos, 03/12/2026 14:00): alinhamento com o cliente [Pendente]', 't')
    expect(e).toMatchObject({ cat: 'Reunião', proj: 'App de Eventos', data: '2026-12-03', hora: '14:00', feito: false, txt: 'alinhamento com o cliente' })
  })

  it('aceita variações de "feito" e de categoria sem acento', () => {
    for (const s of ['Feito', 'feita', 'Concluído', 'concluida', 'OK', 'Entregue']) expect(lerRegistro(`Entrega: relatório [${s}]`, 't').feito, s).toBe(true)
    expect(lerRegistro('Entrega: relatório [Pendente]', 't').feito).toBe(false)
    expect(lerRegistro('reuniao (10/1/27 9h30): kickoff', 't')).toMatchObject({ cat: 'Reunião', data: '2027-01-10', hora: '09:30' })
  })

  it('sem projeto, sem data e só com hora', () => {
    expect(lerRegistro('Ponto forte: mantém o quadro em dia', 'd')).toMatchObject({ cat: 'Ponto forte', proj: '', data: '' })
    expect(lerRegistro('Reunião (14:00): conversa rápida', 't')).toMatchObject({ hora: '14:00', data: '', proj: '' })
  })

  it('linha fora do formato vira registro sem categoria, sem perder nada', () => {
    expect(lerRegistro('Faltou a duas reuniões gerais no último mês', 'a')).toMatchObject({ cat: '', txt: 'Faltou a duas reuniões gerais no último mês' })
    expect(lerRegistro('Observação: chegou atrasado', 'd')).toMatchObject({ cat: '', txt: 'Observação: chegou atrasado' })
    // status desconhecido fica no texto
    expect(lerRegistro('Atraso: algo [Alta, urgente]', 'a')).toMatchObject({ grav: '', txt: 'algo [Alta, urgente]' })
    // destaques não têm status: colchetes ficam no texto
    expect(lerRegistro('Ponto forte: ajuda todo mundo [sempre]', 'd').txt).toBe('ajuda todo mundo [sempre]')
  })
})

describe('escrever(ler(linha)) devolve a mesma linha', () => {
  const casos = {
    d: [
      'Atuação em projeto (Site da Feira, 14/10/2026): conduziu as reuniões com o cliente',
      'Ponto forte: mantém o quadro de tarefas do time sempre em dia',
      'Entrega de destaque (App de Eventos, 20/09/2026): refez a tela de inscrição',
      'Reconhecimento (Painel, Dados Abertos, 01/02/2026): elogiado pelo cliente',
      'Liderança (01/03/2026): organizou o processo seletivo',
      'Outro: ajuda todo mundo [sempre]',
      'Texto livre sem categoria nenhuma',
      'Observação: categoria desconhecida fica como texto',
    ],
    a: [
      'Atraso (App de Eventos, 18/11/2026): entregou 4 dias depois do combinado [Média, Acompanhando]',
      'Comunicação (Proposta Loja Verde, 05/11/2026): ficou uma semana sem responder o cliente [Alta, Em aberto]',
      'Problema em projeto: servidor caiu na demo [Baixa]',
      'Ausência (02/11/2026): faltou à reunião geral [Resolvido]',
      'Comportamento: sem status',
      'Faltou a duas reuniões gerais no último mês',
      'Sem categoria mas com status [Alta, Em aberto]',
    ],
    t: [
      'Reunião (App de Eventos, 03/12/2026 14:00): alinhamento com o cliente [Pendente]',
      'Entrega (Site da Feira de Ciências, 25/11/2026): documento de escopo final [Feito]',
      'Tarefa (14:00): ligar para o cliente [Pendente]',
      'Tarefa (App de Eventos, 06/12/2026): corrigir os bugs [Concluído]',
      'Entrega: relatório sem status',
      'Outro (Semana Tech): comprar o café',
      'comprar café [feita]',
    ],
  }
  for (const [tipo, linhas] of Object.entries(casos))
    for (const linha of linhas)
      it(`${tipo}: ${linha}`, () => {
        expect(escrever(lerRegistro(linha, tipo))).toBe(linha)
      })

  it('escreve o status certo quando a tarefa muda', () => {
    const e = lerRegistro('Tarefa: algo [Concluído]', 't')
    e.feito = false
    expect(escrever(e)).toBe('Tarefa: algo [Pendente]')
    e.feito = true
    expect(escrever(e)).toBe('Tarefa: algo [Concluído]')
    e.stx = ''
    expect(escrever(e)).toBe('Tarefa: algo [Feito]')
  })
})

describe('células', () => {
  it('um registro por linha, também com " | "', () => {
    expect(linhasDaCelula('a\r\nb | c\n\n  d  ')).toEqual(['a', 'b', 'c', 'd'])
    expect(linhasDaCelula('Projeto A|B')).toEqual(['Projeto A|B'])
  })

  it('lê as três células de uma pessoa', () => {
    const reg = lerCelulas({ destaques: 'Ponto forte: x', atencao: 'Atraso: y [Alta]', tarefas: 'Tarefa: z | Entrega: w [Feito]' })
    expect(reg.map((e) => e.tipo + ':' + e.cat)).toEqual(['d:Ponto forte', 'a:Atraso', 't:Tarefa', 't:Entrega'])
  })
})

describe('datas e prazos', () => {
  const agora = new Date(2026, 11, 1, 9, 30) // 01/12/2026 09:30
  const t = (data, hora = '', feito = false) => prazo({ tipo: 't', data, hora, feito }, agora)

  it('converte datas', () => {
    expect(brParaIso('1/2/26')).toBe('2026-02-01')
    expect(brParaIso('01/02/2026')).toBe('2026-02-01')
    expect(brParaIso('2026-02-01')).toBe('')
    expect(fmtData('2026-02-01')).toBe('01/02/2026')
  })

  it('conta dias a partir de hoje, ignorando a hora', () => {
    expect(diasAte('2026-12-01', agora)).toBe(0)
    expect(diasAte('2026-12-02', agora)).toBe(1)
    expect(diasAte('2026-11-29', agora)).toBe(-2)
    expect(diasAte('2027-01-01', agora)).toBe(31)
    expect(diasAte('', agora)).toBeNull()
  })

  it('hoje, amanhã, em alguns dias e atrasada', () => {
    expect(t('2026-12-01', '14:00')).toEqual({ txt: 'Hoje às 14:00', c: 'h' })
    expect(t('2026-12-02')).toEqual({ txt: 'Amanhã', c: 'h' })
    expect(t('2026-12-06')).toEqual({ txt: 'Em 5 dias · 06/12', c: 't' })
    expect(t('2026-11-29')).toEqual({ txt: 'Atrasada há 2 dias', c: 'x' })
    expect(t('2026-11-30')).toEqual({ txt: 'Atrasada há 1 dia', c: 'x' })
    expect(t('2026-12-20')).toEqual({ txt: '20/12/2026', c: 't' })
  })

  it('tarefa feita não fica atrasada', () => {
    expect(t('2026-11-29', '', true)).toEqual({ txt: '29/11/2026', c: 't' })
  })

  it('sem data', () => {
    expect(t('', '10:00')).toEqual({ txt: 'às 10:00', c: 't' })
    expect(t('')).toBeNull()
  })
})
