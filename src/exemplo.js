// Membros de exemplo, com dados fictícios. As datas são calculadas a partir de `agora`
// para sempre existirem itens de hoje, de amanhã e atrasados.

const pad = (n) => String(n).padStart(2, '0')

export const CABECALHO_EXEMPLO = [
  'Nome completo',
  'E-mail',
  'Área',
  'Cargo',
  'Curso',
  'Entrada no CITi',
  'Habilidades',
  'Projetos',
  'Destaques',
  'Pontos de atenção',
  'Tarefas',
]

/**
 * @param {Date} [agora]
 * @returns {string[][]} cabeçalho + uma linha por pessoa
 */
export function linhasExemplo(agora = new Date()) {
  const dd = (n) => {
    const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + n)
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear()
  }
  const L = (...linhas) => linhas.join('\n')

  return [
    CABECALHO_EXEMPLO,
    [
      'Ana Beatriz Lima',
      'ana.lima@example.com',
      'Projetos',
      'Gerente de Projetos',
      'Ciência da Computação',
      '04/03/2024',
      'Gestão ágil, Figma, Comunicação',
      'Site da Feira de Ciências, App de Eventos',
      L(
        `Atuação em projeto (Site da Feira de Ciências, ${dd(-48)}): conduziu as reuniões com o cliente e fechou o escopo uma semana antes do prazo`,
        'Ponto forte: mantém o quadro de tarefas do time sempre em dia',
      ),
      '',
      L(
        `Reunião (App de Eventos, ${dd(2)} 14:00): alinhamento semanal com o cliente [Pendente]`,
        `Entrega (Site da Feira de Ciências, ${dd(-6)}): documento de escopo final [Feito]`,
      ),
    ],
    [
      'Bruno Carvalho',
      'bruno.carvalho@example.com',
      'Tecnologia',
      'Desenvolvedor Front-end',
      'Engenharia da Computação',
      '17/02/2025',
      'React, TypeScript, Tailwind',
      'App de Eventos',
      `Entrega de destaque (App de Eventos, ${dd(-62)}): refez a tela de inscrição e as reclamações do cliente caíram`,
      `Atraso (App de Eventos, ${dd(-13)}): entregou a tela de pagamento 4 dias depois do combinado [Média, Acompanhando]`,
      L(
        `Entrega (App de Eventos, ${dd(-1)}): tela de pagamento revisada [Pendente]`,
        `Tarefa (App de Eventos, ${dd(5)}): corrigir os bugs da homologação [Pendente]`,
      ),
    ],
    [
      'Camila Torres',
      'camila.torres@example.com',
      'Pessoas',
      'Diretora de Pessoas',
      'Psicologia',
      '21/08/2023',
      'Recrutamento, Feedback, Facilitação',
      'Processo Seletivo',
      `Liderança (Processo Seletivo, ${dd(-98)}): organizou o processo seletivo inteiro sem nenhum atraso no cronograma`,
      '',
      L(`Reunião (${dd(0)} 18:30): reunião geral do CITi [Pendente]`, `Tarefa (${dd(-10)}): enviar os feedbacks do processo seletivo [Feito]`),
    ],
    [
      'Diego Nascimento',
      'diego.nascimento@example.com',
      'Negócios',
      'Consultor de Vendas',
      'Administração',
      '02/09/2024',
      'Negociação, CRM, Prospecção',
      'Proposta Loja Verde',
      '',
      L(
        `Comunicação (Proposta Loja Verde, ${dd(-26)}): ficou uma semana sem responder o cliente [Alta, Em aberto]`,
        'Faltou a duas reuniões gerais no último mês',
      ),
      L(
        `Reunião (Proposta Loja Verde, ${dd(1)} 10:00): conversa com o cliente para retomar o contato [Pendente]`,
        `Entrega (Proposta Loja Verde, ${dd(3)}): proposta comercial revisada [Pendente]`,
      ),
    ],
    [
      'Eduarda Freitas',
      '',
      'Marketing',
      'Designer',
      'Design',
      '11/08/2025',
      'Identidade visual, Canva, Motion',
      'Semana Tech',
      'Ponto forte: criatividade nas campanhas do Instagram',
      `Atraso (Semana Tech, ${dd(-21)}): peças entregues com 2 dias de atraso [Baixa, Resolvido]`,
      `Entrega (Semana Tech, ${dd(4)}): artes de divulgação da segunda semana [Pendente]`,
    ],
    [
      'Felipe Andrade',
      'felipe.andrade@example.com',
      'Tecnologia',
      'Desenvolvedor Back-end',
      'Sistemas de Informação',
      '04/03/2024',
      'Node.js, PostgreSQL, Docker',
      'App de Eventos',
      `Entrega de destaque (App de Eventos, ${dd(-19)}): montou a API de inscrições com testes automatizados`,
      '',
      `Tarefa (App de Eventos, ${dd(-3)}): documentar a API de inscrições [Feito]`,
    ],
    [
      'Gabriela Rocha',
      'gabriela.rocha@example.com',
      'Dados',
      'Analista de Dados',
      'Estatística',
      '21/08/2023',
      'Python, SQL, Power BI',
      'Painel de Indicadores',
      `Reconhecimento (Painel de Indicadores, ${dd(-42)}): o painel foi elogiado pelo cliente na entrega final`,
      '',
      `Entrega (Painel de Indicadores, ${dd(9)}): relatório mensal do painel [Pendente]`,
    ],
    [
      'Henrique Souza',
      'henrique.souza@example.com',
      'Projetos',
      'Scrum Master',
      'Sistemas de Informação',
      '02/09/2024',
      'Scrum, Jira, Mediação',
      'App de Eventos',
      `Liderança (App de Eventos, ${dd(-11)}): reorganizou a sprint depois do atraso da tela de pagamento`,
      '',
      `Reunião (App de Eventos, ${dd(0)} 16:00): retrospectiva da sprint [Pendente]`,
    ],
  ]
}
