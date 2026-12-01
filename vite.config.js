import { defineConfig } from 'vite'

// Nome do repositório no GitHub. O site fica em https://<usuario>.github.io/<repositorio>/
// No GitHub Actions o nome vem da variável BASE_PATH, então renomear o repositório não quebra o deploy.
const REPOSITORIO = 'perfis-citi'

export default defineConfig(({ command }) => ({
  base: command === 'build' ? process.env.BASE_PATH || `/${REPOSITORIO}/` : '/',
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
}))
