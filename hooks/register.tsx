import type { Register, ThemeSetArgs } from 'claude-code'

import { buildStill } from './fondo.js'
import { makeColors } from './make-colors.js'

// Negro, blanco y grises: el acento es el blanco de una célula recién nacida.
const { theme, problems } = makeColors({
  label: 'Vida',
  only: 'dark',
  roles: { accent: '#d4d4d4', danger: '#d9776a', success: '#86b49a', warning: '#c9a46a', pro: '#a49ac4' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#000000',
        'surface-1': '#0a0a0a',
        'surface-2': '#101010',
        'surface-3': '#161616',
        'text-primary': '#ededed',
        'text-secondary': '#bdbdbd',
        'text-muted': '#949494',
      },
    },
  },
})

const STILL = buildStill()
const ALT = 'El juego de la vida en pixel art, en blanco, negro y grises: células pequeñas que nacen blancas y se apagan hacia gris'

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'vida-2', glass: { blur: 16, tint: '#000000', opacity: 0.6 } },
}

// Tu mensaje como una célula: esquinas en escalón de píxel, en grises.
const STEP = 'M4 0H20V2H22V4H24V20H22V22H20V24H4V22H2V20H0V4H2V2H4Z'
const INNER = 'M4 2H20V4H22V20H20V22H4V20H2V4H4Z'

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    UserMessage: {
      color: '#ededed',
      backgroundColor: '#111111',
      padding: 14,
      fill: { vector: { viewBox: 24, slice: 8, paths: [{ d: STEP, color: '#2e2e2e' }, { d: INNER, color: '#111111' }] } },
    },
    ToolUse: { fontFamily: ['mono'], color: '#bdbdbd', backgroundColor: '#0a0a0a', radius: 4, paddingX: 8 },
  },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    let set

    try {
      set = await $.theme.set(LOOK)
    } catch (error) {
      $.ui.log(String(error))
      set = await $.theme.set(BASE)
    }
    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.plugin !== 'vida-pixel') {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)

    return (
      <Shader module="./vida.ts">
        <Svg source={STILL} alt={ALT} isInteractive />
      </Shader>
    )
  })
}
