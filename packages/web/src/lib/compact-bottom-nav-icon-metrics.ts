/** ViewBox e tamanho óptico — paridade Ant Design × Canvas bottom nav / tiles. */
export const COMPACT_NAV_ICON_VIEWBOX = '64 64 896 896'
export const COMPACT_NAV_ICON_PX = 20

/** Triângulo 1+2 — escala +~52% para footprint 20px (DOM 29/11, paridade Canvas). */
export const FAMILY_HEART_CLUSTER = {
  top: { cx: 512, cy: 272, scaleActive: 0.56, scaleIdle: 0.53 },
  left: { cx: 312, cy: 512, scaleActive: 0.5, scaleIdle: 0.47 },
  right: { cx: 712, cy: 512, scaleActive: 0.5, scaleIdle: 0.47 },
} as const