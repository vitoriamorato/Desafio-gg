import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import * as XLSX from 'xlsx'
import { lerCSV, lerPlanilha, linhasDoXLSX } from '../src/planilha.js'
import { mapearColunas, CAMPOS } from '../src/colunas.js'
import { arrumaNome, arrumaArea, iniciais } from '../src/texto.js'
import { escrever } from '../src/registros.js'

const exemplo = (nome) => readFileSync(new URL('../exemplos/' + nome, import.meta.url))
const lerA = () => lerPlanilha(linhasDoXLSX(XLSX, exemplo('planilha-a.xlsx')))
const lerB = () => lerPlanilha(lerCSV(exemplo('planilha-b.csv').toString('utf8')))

describe('lerCSV', () => {
  it('detecta ponto e vírgula, vírgula e tab', () => {
    expect(lerCSV('a;b;c\n1;2;3')).toEqual([['a', 'b', 'c'], ['1', '2', '3']])
    expect(lerCSV('a,b,c\n1,2,3')).toEqual([['a', 'b', 'c'], ['1', '2', '3']])
    expect(lerCSV('a\tb\tc\n1\t2\t3')).toEqual([['a', 'b', 'c'], ['1', '2', '3']])
  })

  it('não se confunde com separador dentro de aspas no cabeçalho', () => {
    expect(lerCSV('"Nome; completo",Área,Cargo\nAna,Tec,Dev')[0]).toEqual(['Nome; completo', 'Área', 'Cargo'])
  })

  it('respeita aspas, aspas duplas e quebras de linha dentro da célula', () => {
    const txt = 'Nome;Sobre\r\n"Ana";"Disse ""oi""\nem duas linhas; com ponto e vírgula"\r\nBruno;x\r\n'
    expect(lerCSV(txt)).toEqual([
      ['Nome', 'Sobre'],
      ['Ana', 'Disse "oi"\nem duas linhas; com ponto e vírgula'],
      ['Bruno', 'x'],
    ])
  })

  it('ignora o BOM e células vazias no fim', () => {
    expect(lerCSV('﻿Nome;Área;\nAna;;')).toEqual([['Nome', 'Área', ''], ['Ana', '', '']])
  })
})

describe('mapearColunas', () => {
  const campoDe = (nome) => {
    const { mapa } = mapearColunas([nome])
    return Object.keys(mapa)[0]
  }

  it('reconhece todos os sinônimos, sem acento e sem maiúsculas', () => {
    const casos = {
      nome: ['Nome', 'NOME COMPLETO', 'Nome do membro', 'Membro', 'Pessoa', 'Name', 'Full name'],
      email: ['email', 'E-mail', 'E-mail institucional', 'Correio', 'Mail'],
      area: ['Área', 'AREA', 'Setor', 'Núcleo', 'Departamento', 'Diretoria', 'Time', 'Equipe'],
      cargo: ['Cargo', 'Função', 'Papel', 'Posição', 'Role'],
      curso: ['Curso', 'Graduação', 'Course'],
      periodo: ['Período', 'Semestre'],
      entrada: ['Entrada', 'Entrada no CITi', 'Ingresso', 'Data de entrada', 'Data de ingresso', 'Desde'],
      linkedin: ['LinkedIn', 'Perfil LinkedIn', 'Perfil no LinkedIn'],
      habilidades: ['Habilidades', 'Skills', 'Competências', 'Ferramentas'],
      sobre: ['Sobre', 'Bio', 'Descrição', 'Curiosidade'],
      destaques: ['Destaques', 'Destaque', 'Pontos positivos', 'Pontos fortes', 'Aspectos positivos', 'Elogios', 'Conquistas', 'Reconhecimentos'],
      atencao: ['Pontos de atenção', 'Atenção', 'Pontos de melhoria', 'Atrasos', 'Atraso', 'Ocorrências', 'Problemas', 'Alertas'],
      tarefas: ['Tarefas', 'A fazer', 'Afazeres', 'Pendências', 'Agenda', 'Compromissos', 'Entregas', 'Prazos', 'To do'],
      projetos: ['Projetos', 'Projeto', 'Atuação em projetos', 'Projetos atuais'],
    }
    for (const [campo, nomes] of Object.entries(casos)) for (const n of nomes) expect(campoDe(n), n).toBe(campo)
    expect(Object.keys(casos)).toEqual(CAMPOS.map((f) => f.k))
  })

  it('usa "contém" depois do nome exato', () => {
    expect(campoDe('Nome da pessoa no crachá')).toBe('nome')
    expect(campoDe('Cargo atual')).toBe('cargo')
    expect(campoDe('Habilidades técnicas')).toBe('habilidades')
  })

  it('dá prioridade a Destaques, Atenção e Tarefas sobre Projetos', () => {
    expect(campoDe('Atrasos em projetos')).toBe('atencao')
    expect(campoDe('Destaques nos projetos')).toBe('destaques')
    expect(campoDe('Entregas do projeto')).toBe('tarefas')
    expect(campoDe('Projetos que participou')).toBe('projetos')
  })

  it('usa cada campo uma vez só e deixa o resto como outros dados', () => {
    const cab = ['Nome', 'Nome completo', 'Cidade', '', 'Projeto', 'Projetos atuais']
    const { mapa, outras } = mapearColunas(cab)
    expect(mapa).toEqual({ nome: 0, projetos: 4 })
    expect(outras).toEqual([1, 2, 5])
  })

  it('o nome exato ganha de "contém" mesmo vindo depois', () => {
    const { mapa } = mapearColunas(['Data de entrada do e-mail', 'Entrada'])
    expect(mapa.entrada).toBe(1)
  })
})

describe('limpeza', () => {
  it('arruma nomes em caixa alta ou baixa', () => {
    expect(arrumaNome('ANA BEATRIZ  LIMA ')).toBe('Ana Beatriz Lima')
    expect(arrumaNome('maria das dores e silva')).toBe('Maria das Dores e Silva')
    expect(arrumaNome('DE SOUZA')).toBe('De Souza')
    expect(arrumaNome('Ana McDonald da Silva')).toBe('Ana McDonald da Silva')
  })
  it('arruma área e iniciais', () => {
    expect(arrumaArea('  TECNOLOGIA ')).toBe('Tecnologia')
    expect(arrumaArea('gestão de pessoas')).toBe('Gestão de pessoas')
    expect(iniciais('Ana Beatriz da Lima')).toBe('AL')
    expect(iniciais('Bruno')).toBe('B')
  })
})

describe('lerPlanilha', () => {
  it('dá erro claro para planilha vazia ou sem coluna de nome', () => {
    expect(lerPlanilha([]).erro).toMatch(/vazia/)
    expect(lerPlanilha([['', ''], ['  ', '']]).erro).toMatch(/vazia/)
    expect(lerPlanilha([['Nome', 'Área']]).erro).toMatch(/cabeçalho/)
    expect(lerPlanilha([['Cargo', 'Área'], ['Dev', 'Tec']]).erro).toMatch(/Renomeie a coluna para “Nome” e tente de novo/)
  })

  it('ignora linhas vazias e linhas sem nome, e guarda colunas desconhecidas', () => {
    const r = lerPlanilha([
      ['Nome', 'Setor', 'Cidade'],
      ['', '', ''],
      ['JOÃO DA SILVA', 'MARKETING', 'Recife'],
      ['', 'Tec', 'Olinda'],
    ])
    expect(r.pessoas).toHaveLength(1)
    expect(r.pessoas[0]).toMatchObject({ nome: 'João da Silva', area: 'Marketing', extras: { Cidade: 'Recife' } })
  })
})

describe('planilhas de exemplo', () => {
  const CAMPOS_COMUNS = ['nome', 'email', 'area', 'cargo', 'curso', 'entrada', 'habilidades', 'projetos']
  const resumo = (r) =>
    r.pessoas.map((p) => ({ ...Object.fromEntries(CAMPOS_COMUNS.map((k) => [k, p[k]])), reg: p.reg.map((e) => e.tipo + ' ' + escrever(e)) }))

  it('a planilha A (.xlsx) é lida com as colunas certas', () => {
    const r = lerA()
    expect(r.erro).toBeUndefined()
    expect(r.pessoas).toHaveLength(8)
    expect(r.mapa).toMatchObject({ nome: 0, area: 1, cargo: 2, email: 3, curso: 4, entrada: 5, habilidades: 6, projetos: 7, destaques: 8, atencao: 9, tarefas: 10 })
    const ana = r.pessoas[0]
    expect(ana).toMatchObject({ nome: 'Ana Beatriz Lima', email: 'ana.lima@example.com', area: 'Projetos', cargo: 'Gerente de Projetos', entrada: '04/03/2024' })
    expect(ana.extras).toEqual({ Camiseta: 'M' })
  })

  it('a planilha B (.csv) é lida com as colunas certas, limpando nomes e áreas', () => {
    const r = lerB()
    expect(r.erro).toBeUndefined()
    expect(r.pessoas.map((p) => p.nome)).toEqual([
      'Ana Beatriz Lima',
      'Bruno Carvalho',
      'Camila Torres',
      'Diego Nascimento',
      'Eduarda Freitas',
      'Felipe Andrade',
      'Gabriela Rocha',
      'Henrique Souza',
    ])
    expect(r.pessoas[1]).toMatchObject({ area: 'Tecnologia', extras: { 'Observações': 'Prefere reuniões pela manhã' } })
  })

  it('as duas planilhas geram as mesmas pessoas com os mesmos campos', () => {
    expect(resumo(lerA())).toEqual(resumo(lerB()))
  })
})
