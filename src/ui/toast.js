import { $, h } from './dom.js'

let timer = 0

/**
 * Aviso que some sozinho. Com `desfazer`, mostra o botão "Desfazer" e fica mais tempo na tela.
 * O #toast tem role="status", então leitores de tela anunciam a mensagem.
 */
export function toast(msg, desfazer) {
  const t = $('#toast')
  clearTimeout(timer)
  t.replaceChildren(h('span', {}, msg))
  if (desfazer)
    t.append(
      h(
        'button',
        {
          type: 'button',
          class: 'btn sm',
          onclick: () => {
            t.hidden = true
            desfazer()
          },
        },
        'Desfazer',
      ),
    )
  t.hidden = false
  timer = setTimeout(() => (t.hidden = true), desfazer ? 7000 : 3500)
}
