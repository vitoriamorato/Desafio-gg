import { defineConfig } from 'vite'

// Caminho onde o site fica publicado.
// Railway (e localmente): na raiz do domínio, então '/'.
// GitHub Pages: o workflow define BASE_PATH=/<repositorio>/.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
})
