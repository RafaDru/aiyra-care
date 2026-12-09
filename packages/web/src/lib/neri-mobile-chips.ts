/** Chips do carrossel Neri (modo chat) — vacinas só via «Falar sobre». */
export const NERI_MOBILE_HEADER_CHIP_IDS = ['pessoa', 'falar', 'conversas'] as const

export type NeriMobileHeaderChipId = (typeof NERI_MOBILE_HEADER_CHIP_IDS)[number]