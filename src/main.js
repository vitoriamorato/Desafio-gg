import './estilos.css'
import { app, iniciarEstado, setOcultar } from './estado.js'
import { configurarLista, desenharLista } from './ui/lista.js'

iniciarEstado()

function render() {
  desenharLista()
}

app.aoSalvar = () => {
  document.querySelector('#avisoSalvar').hidden = app.podeSalvar
}

configurarLista({
  aoAbrir: () => {},
  aoOcultar: (v) => {
    setOcultar(v)
    render()
  },
})

render()
