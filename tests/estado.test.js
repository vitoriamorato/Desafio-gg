import { describe, it, expect } from 'vitest'
import { estadoExemplo, importarPessoas, gerarCSV, mesmaPessoa, atrasadas, pendentes } from '../src/estado.js'
import { lerCSV, lerPlanilha } from '../src/planilha.js'
import { escrever, lerRegistro } from '../src/registros.js'
import { proximos7Dias } from '../src/ui/lista.js'

const AGORA = new Date(2026, 11, 1, 9, 0)
const reler = (csv) => lerPlanilha(lerCSV('﻿' + csv))
/** Retrato de uma lista, sem os ids, para comparar. */
const retrato = (pessoas) =>
  pessoas.map((p) => {
    const { id, reg, ...resto } = p
    return { ...resto, reg: reg.map((e) => e.tipo + ' ' + escrever(e)).sort() }
  })

describe('exportar CSV', () => {
  it('usa ; e colunas padronizadas na ordem combinada', () => {
    const csv = gerarCSV(estadoExemplo(AGORA).pessoas)
    expect(csv.split('\r\n')[0]).toBe('Nome;E-mail;Área;Cargo;Curso;Entrada no CITi;Habilidades;Projetos;Destaques;Pontos de atenção;Tarefas')
  })

  it('exportar e importar de volta (substituindo) não perde nada', () => {
    const st = estadoExemplo(AGORA)
    st.pessoas[0].extras = { 'Cidade; UF': 'Recife; PE', Obs: 'disse "oi"\nem duas linhas' }
    st.pessoas[1].sobre = '  começa com espaço'
    const r = reler(gerarCSV(st.pessoas))
    expect(r.erro).toBeUndefined()
    // "sobre" com espaço sobrando é limpo na leitura
    st.pessoas[1].sobre = 'começa com espaço'
    expect(retrato(r.pessoas)).toEqual(retrato(st.pessoas))
  })

  it('exportar e importar de novo somando não duplica pessoas nem registros', () => {
    const st = estadoExemplo(AGORA)
    st.fonte = 'planilha'
    const antes = retrato(st.pessoas)
    const r = reler(gerarCSV(st.pessoas))
    const res = importarPessoas(st, r.pessoas, false)
    expect(res).toEqual({ novos: 0, atualizados: 8, substituiu: false })
    expect(retrato(st.pessoas)).toEqual(antes)
    // e de novo, para garantir
    importarPessoas(st, reler(gerarCSV(st.pessoas)).pessoas, false)
    expect(retrato(st.pessoas)).toEqual(antes)
  })
})

describe('importar', () => {
  const pessoa = (nome, email = '', extra = {}) => ({ id: nome, nome, email, area: '', cargo: '', extras: {}, reg: [], ...extra })

  it('na lista de exemplo, a primeira planilha substitui tudo', () => {
    const st = estadoExemplo(AGORA)
    const res = importarPessoas(st, [pessoa('Zé')], false)
    expect(res.substituiu).toBe(true)
    expect(st).toMatchObject({ fonte: 'planilha', pessoas: [{ nome: 'Zé' }] })
  })

  it('somar atualiza pelo e-mail, ou pelo nome quando não há e-mail', () => {
    const st = { fonte: 'planilha', pessoas: [pessoa('Ana Lima', 'ana@x.com', { cargo: 'Dev' }), pessoa('Bruno')] }
    const res = importarPessoas(
      st,
      [
        pessoa('Ana B. Lima', 'ANA@x.com', { cargo: 'Gerente', reg: [lerRegistro('Ponto forte: x', 'd')] }),
        pessoa('bruno', '', { area: 'Tec' }),
        pessoa('Carla'),
      ],
      false,
    )
    expect(res).toEqual({ novos: 1, atualizados: 2, substituiu: false })
    expect(st.pessoas.map((p) => [p.nome, p.cargo, p.area, p.reg.length])).toEqual([
      ['Ana Lima', 'Gerente', '', 1],
      ['Bruno', '', 'Tec', 0],
      ['Carla', '', '', 0],
    ])
  })

  it('substituir troca a lista', () => {
    const st = { fonte: 'planilha', pessoas: [pessoa('Ana')] }
    importarPessoas(st, [pessoa('Bia')], true)
    expect(st.pessoas.map((p) => p.nome)).toEqual(['Bia'])
  })

  it('mesmaPessoa', () => {
    expect(mesmaPessoa({ nome: 'A', email: 'a@x' }, { nome: 'B', email: 'A@X' })).toBe(true)
    expect(mesmaPessoa({ nome: 'Ana', email: 'a@x' }, { nome: 'Ana', email: 'b@x' })).toBe(false)
    expect(mesmaPessoa({ nome: 'Ana Lima', email: '' }, { nome: 'ANA LIMA', email: 'a@x' })).toBe(true)
  })
})

describe('exemplo e agenda', () => {
  it('o exemplo sempre tem itens de hoje, de amanhã e atrasados', () => {
    const P = estadoExemplo(AGORA).pessoas
    const ag = proximos7Dias(P, AGORA)
    const dias = ag.map(({ e }) => e.data)
    expect(dias).toContain('2026-12-01')
    expect(dias).toContain('2026-12-02')
    expect(P.flatMap((p) => atrasadas(p, AGORA)).length).toBeGreaterThan(0)
    // ordenado por data e hora, e só pendentes até 7 dias
    expect([...dias].sort()).toEqual(dias)
    expect(ag.every(({ e }) => !e.feito && e.data <= '2026-12-08')).toBe(true)
    expect(P.flatMap(pendentes).length).toBeGreaterThan(ag.length)
  })
})
