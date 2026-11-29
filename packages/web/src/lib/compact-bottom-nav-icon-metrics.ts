/** ViewBox e tamanho óptico — paridade Ant Design × Canvas bottom nav / tiles. */
export const COMPACT_NAV_ICON_VIEWBOX = '64 64 896 896'
export const COMPACT_NAV_ICON_PX = 20

/** Triângulo 1+2 — cabe no mesmo ink box que Início/Serviços (Canvas v7.8). */
export const FAMILY_HEART_CLUSTER = {
  top: { cx: 512, cy: 300, scaleActive: 0.38, scaleIdle: 0.36 },
  left: { cx: 368, cy: 492, scaleActive: 0.335, scaleIdle: 0.315 },
  right: { cx: 656, cy: 492, scaleActive: 0.335, scaleIdle: 0.315 },
} as const