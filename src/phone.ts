export const phone=matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px)')
export const phoneMediaGain=phone.matches ? 10**(-15/20) : 1
export const phoneUiGain=phone.matches ? 10**(-5/20) : 1
