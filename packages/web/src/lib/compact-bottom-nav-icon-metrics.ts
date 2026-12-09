/** ViewBox e tamanho óptico — paridade Ant Design × Canvas bottom nav / tiles. */
export const COMPACT_NAV_ICON_VIEWBOX = '64 64 896 896'
export const COMPACT_NAV_ICON_PX = 20

/** Triângulo 1+2 — escala +~52% para footprint 20px (DOM 29/11, paridade Canvas). */
export const FAMILY_HEART_CLUSTER = {
  top: { cx: 512, cy: 288, scaleActive: 0.58, scaleIdle: 0.55 },
  left: { cx: 360, cy: 498, scaleActive: 0.51, scaleIdle: 0.48 },
  right: { cx: 664, cy: 498, scaleActive: 0.51, scaleIdle: 0.48 },
} as const