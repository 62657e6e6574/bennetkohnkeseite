export const phone=matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px)')
// At default settings ctrlz plays around -34 LUFS. Leave the quieter rain below it.
export const phoneMusicGain=phone.matches ? 10**(2/20) : 1
export const phoneUiGain=phone.matches ? 10**(-2/20) : 1
export const standalone=matchMedia('(display-mode: standalone)').matches || !!(navigator as Navigator & {standalone?:boolean}).standalone
