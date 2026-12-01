import './estilos.css'
import { app, iniciarEstado, setOcultar } from './estado.js'
import { configurarLista, desenharLista } from './ui/lista.js'
import { configurarPerfil, abrirPerfil } from './ui/perfil.js'
import { configurarAdicionar, atualizarAdicionar } from './ui/adicionar.js'
import { iniciarCampo } from './ui/campo-flores.js'

iniciarEstado()

function render() {
  desenharLista()
  atualizarAdicionar()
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
configurarAdicionar({ aoMudar: render })
iniciarCampo(document.querySelector('#campo'))

render()
