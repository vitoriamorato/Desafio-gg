# Perfis do CITi

Página para acompanhar os membros do CITi: o que floresce nos projetos (destaques), o que pede um olhar atento (pontos de atenção) e o que vem pela frente (a fazer).

Você envia a planilha de membros, a página lê tudo **no seu navegador** e mostra os perfis. Nada vai para servidor.

## Privacidade (regras do desafio)

- A planilha é lida no navegador. Não há backend, banco de dados, analytics nem envio de dados para lugar nenhum.
- O que você registra fica no `localStorage` deste navegador (chave `citi-perfis:v2`). Para guardar de vez ou passar para o time, use **Baixar planilha atualizada (.csv)**. Se o navegador bloquear o armazenamento, a página continua funcionando e avisa que é preciso exportar.
- **Nunca suba planilha real para o GitHub.** O `.gitignore` ignora `*.xlsx`, `*.xls` e `*.csv`, exceto dentro de `exemplos/`, que só tem dados fictícios.
- Sem chave de API e sem IA: a plataforma funciona sozinha.
- Dado da planilha entra na página só como texto (nunca com `innerHTML`).
- Os únicos recursos externos são as fontes do Google Fonts (Great Vibes e Nunito).

## Como rodar

Precisa do Node 20 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes do Vitest
npm run build    # gera o site em dist/
npm run exemplos # recria exemplos/planilha-a.xlsx e exemplos/planilha-b.csv
```

O leitor de Excel (SheetJS) vem do CDN oficial, porque o pacote `xlsx` do npm está desatualizado:
`npm i https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`. Ele só é baixado pela página quando alguém envia um .xlsx ou .xls.

## Como publicar (GitHub Pages)

1. Crie um repositório no GitHub (por exemplo `perfis-citi`) e envie o código:
   ```bash
   git remote add origin git@github.com:<usuario>/perfis-citi.git
   git push -u origin main
   ```
2. No repositório, vá em **Settings → Pages** e, em **Source**, escolha **GitHub Actions**.
3. Cada push na `main` roda os testes, gera o site e publica em `https://<usuario>.github.io/<repositorio>/`.

O `base` do Vite vem do nome do repositório (variável `BASE_PATH` no workflow). Para gerar localmente com outro nome, troque `REPOSITORIO` em `vite.config.js`.

## Formato da planilha

- Aceita `.xlsx`, `.xls` e `.csv` (separador `;`, `,` ou tab, com ou sem BOM). Do Excel, só a primeira aba é lida; datas viram `dd/mm/aaaa`.
- A primeira linha é o cabeçalho. Linhas vazias são ignoradas. Só a coluna de nome é obrigatória.
- As colunas são reconhecidas sem acento e sem maiúsculas: primeiro pelo nome exato, depois por "o nome da coluna contém a palavra". Cada campo é usado uma vez.

| Campo | Nomes de coluna aceitos |
| --- | --- |
| Nome | nome, nome completo, nome do membro, membro, pessoa, name, full name |
| E-mail | email, e-mail, email institucional, correio, mail |
| Área | área, setor, núcleo, departamento, diretoria, time, equipe |
| Cargo | cargo, função, papel, posição, role |
| Curso | curso, graduação, course |
| Período | período, semestre |
| Entrada no CITi | entrada, entrada no CITi, ingresso, data de entrada, data de ingresso, desde |
| LinkedIn | linkedin, perfil linkedin, perfil no linkedin |
| Habilidades | habilidades, skills, competências, ferramentas |
| Sobre | sobre, bio, descrição, curiosidade |
| Destaques | destaques, destaque, pontos positivos, pontos fortes, aspectos positivos, elogios, conquistas, reconhecimentos |
| Pontos de atenção | pontos de atenção, atenção, pontos de melhoria, atrasos, atraso, ocorrências, problemas, alertas |
| Tarefas | tarefas, a fazer, afazeres, pendências, agenda, compromissos, entregas, prazos, to do |
| Projetos | projetos, projeto, atuação em projetos, projetos atuais |

- Na busca por "contém", Destaques, Pontos de atenção e Tarefas vêm antes de Projetos: "Atrasos em projetos" vira Pontos de atenção.
- Colunas não reconhecidas aparecem no perfil como "outros dados", com o nome original.
- Nomes em CAIXA ALTA ou caixa baixa viram "Ana Beatriz Lima"; a área fica com só a primeira letra maiúscula.

As duas planilhas de `exemplos/` têm as mesmas pessoas fictícias com colunas de nomes e ordens diferentes. As datas delas são fixas (a partir de 01/12/2026); o exemplo que aparece na primeira visita calcula as datas a partir de hoje.

### Registros dentro da célula

As colunas Destaques, Pontos de atenção e Tarefas têm um registro por linha da célula (também vale ` | ` como separador):

```
Categoria (Projeto, dd/mm/aaaa hh:mm): descrição [status]
```

Projeto, data, hora e status são opcionais. Exemplos:

```
Atuação em projeto (Site da Feira, 14/10/2026): conduziu as reuniões com o cliente
Atraso (App de Eventos, 18/11/2026): entregou 4 dias depois do combinado [Média, Acompanhando]
Reunião (App de Eventos, 03/12/2026 14:00): alinhamento com o cliente [Pendente]
```

| Coluna | Categorias | Status |
| --- | --- | --- |
| Destaques | Atuação em projeto, Ponto forte, Entrega de destaque, Reconhecimento, Liderança, Outro | — |
| Pontos de atenção | Atraso, Problema em projeto, Comunicação, Ausência, Comportamento, Outro | gravidade (Baixa, Média, Alta) e situação (Em aberto, Acompanhando, Resolvido) |
| Tarefas | Entrega, Reunião, Tarefa, Outro | Pendente ou Feito (também feita, concluído, ok, entregue) |

Uma linha fora do formato vira um registro sem categoria; nada é descartado. Uma linha no formato é escrita de volta exatamente igual.

## Exportar

**Baixar planilha atualizada (.csv)** gera um CSV com `;` e BOM (abre certo no Excel), com as colunas Nome, E-mail, Área, Cargo, os demais campos preenchidos, Destaques, Pontos de atenção, Tarefas e os outros dados. Essa planilha pode ser enviada de volta sem perder nada. Ao enviar com **Somar à lista atual**, quem já existe é atualizado (pelo e-mail ou, sem e-mail, pelo nome) e registros iguais não são duplicados.

## Organização do código

```
index.html             estrutura da página
src/
  main.js              inicia a página e liga os eventos
  texto.js             normalizar, limpar nomes e áreas, iniciais
  colunas.js           campos, sinônimos e mapeamento de colunas
  planilha.js          leitura de CSV e XLSX e conversão em pessoas
  registros.js         ler e escrever registros, datas e prazos
  estado.js            estado, localStorage, importar (somar/substituir), exportar CSV
  exemplo.js           membros de exemplo (fictícios)
  ui/                  lista, perfil, adicionar, campo de flores, aviso (toast), helpers de DOM
  estilos.css
exemplos/              planilhas fictícias
scripts/               gerador das planilhas de exemplo
tests/                 testes do Vitest
```
