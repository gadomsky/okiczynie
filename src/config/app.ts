/** Ustawienia symulatora, które nie są przepisami podatkowymi. */

/** Zakres średniego zwrotu rocznego, w procentach: suwak, próg i mapa. */
export const RETURN_RANGE = { min: -10, max: 20 } as const

/** Różnica poniżej tej części wyniku to praktycznie remis. */
export const TIE_THRESHOLD = 0.01

/** Osie mapy ciepła. */
export const HEAT_RETURN_STEP = 2
export const HEAT_YEARS: readonly number[] = [1, 5, 10, 15, 20, 25, 30, 35, 40]
