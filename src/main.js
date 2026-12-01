import './estilos.css'
import { app, iniciarEstado, setOcultar } from './estado.js'
import { configurarLista, desenharLista } from './ui/lista.js'
import { configurarPerfil, abrirPerfil } from './ui/perfil.js'

iniciarEstado()

function render() {
  desenharLista()
}

app.aoSalvar = () => {
  document.querySelector('#avisoSalvar').hidden = app.podeSalvar
}

configurarLista({
  aoAbrir: abrirPerfil,
  aoOcultar: (v) => {
    setOcultar(v)
    render()
  },
})
configurarPerfil({ aoFechar: render })

render()
