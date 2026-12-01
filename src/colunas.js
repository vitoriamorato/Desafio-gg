import { norm } from './texto.js'

/**
 * Campos que a plataforma entende e os nomes de coluna aceitos para cada um.
 * Os sinônimos são comparados sem acento e sem maiúsculas (ver norm).
 * A ordem importa na busca por "contém": Destaques, Pontos de atenção e Tarefas
 * vêm antes de Projetos, então "Atrasos em projetos" vira Pontos de atenção.
 */
export const CAMPOS = [
  { k: 'nome', rot: 'Nome', sin: ['nome', 'nome completo', 'nome do membro', 'membro', 'pessoa', 'name', 'full name'] },
  { k: 'email', rot: 'E-mail', sin: ['email', 'e-mail', 'email institucional', 'e-mail institucional', 'correio', 'mail'] },
  { k: 'area', rot: 'Área', sin: ['área', 'setor', 'núcleo', 'departamento', 'diretoria', 'time', 'equipe'] },
  { k: 'cargo', rot: 'Cargo', sin: ['cargo', 'função', 'papel', 'posição', 'role'] },
  { k: 'curso', rot: 'Curso', sin: ['curso', 'graduação', 'course'] },
  { k: 'periodo', rot: 'Período', sin: ['período', 'semestre'] },
  { k: 'entrada', rot: 'Entrada no CITi', sin: ['entrada', 'entrada no CITi', 'ingresso', 'data de entrada', 'data de ingresso', 'desde'] },
  { k: 'linkedin', rot: 'LinkedIn', sin: ['linkedin', 'perfil linkedin', 'perfil no linkedin'] },
  { k: 'habilidades', rot: 'Habilidades', sin: ['habilidades', 'skills', 'competências', 'ferramentas'] },
  { k: 'sobre', rot: 'Sobre', sin: ['sobre', 'bio', 'descrição', 'curiosidade'] },
  {
    k: 'destaques',
    rot: 'Destaques',
    sin: ['destaques', 'destaque', 'pontos positivos', 'pontos fortes', 'aspectos positivos', 'elogios', 'conquistas', 'reconhecimentos'],
  },
  {
    k: 'atencao',
    rot: 'Pontos de atenção',
    sin: ['pontos de atenção', 'ponto de atenção', 'atenção', 'pontos de melhoria', 'atrasos', 'atraso', 'ocorrências', 'problemas', 'alertas'],
  },
  {
    k: 'tarefas',
    rot: 'Tarefas',
    sin: ['tarefas', 'a fazer', 'afazeres', 'pendências', 'agenda', 'compromissos', 'entregas', 'prazos', 'to do'],
  },
  { k: 'projetos', rot: 'Projetos', sin: ['projetos', 'projeto', 'atuação em projetos', 'projetos atuais'] },
].map((f) => ({ ...f, sin: f.sin.map(norm) }))

/** Campos de informação mostrados na tabela "Dados da planilha" (na ordem da exportação). */
export const INFO = ['email', 'area', 'cargo', 'curso', 'periodo', 'entrada', 'linkedin', 'habilidades', 'sobre', 'projetos']

export const rotulo = (k) => CAMPOS.find((f) => f.k === k)?.rot ?? k

/**
 * Descobre qual coluna é qual campo.
 * 1º passo: nome exato. 2º passo: o nome da coluna contém a palavra inteira.
 * Cada campo e cada coluna são usados uma vez só.
 * @param {string[]} cab cabeçalho
 * @returns {{ mapa: Record<string, number>, outras: number[] }}
 */
export function mapearColunas(cab) {
  const mapa = {}
  const usadas = new Set()
  const nomes = cab.map(norm)

  nomes.forEach((n, i) => {
    if (!n) return
    const f = CAMPOS.find((f) => !(f.k in mapa) && f.sin.includes(n))
    if (f) {
      mapa[f.k] = i
      usadas.add(i)
    }
  })

  nomes.forEach((n, i) => {
    if (!n || usadas.has(i)) return
    const com = ' ' + n + ' '
    const f = CAMPOS.find((f) => !(f.k in mapa) && f.sin.some((s) => com.includes(' ' + s + ' ')))
    if (f) {
      mapa[f.k] = i
      usadas.add(i)
    }
  })

  const outras = nomes.map((n, i) => i).filter((i) => !usadas.has(i) && nomes[i])
  return { mapa, outras }
}
