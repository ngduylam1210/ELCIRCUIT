import { useLanguage } from '../i18n'
import type { PartSymbol } from '../data/components'

const paths: Record<PartSymbol, string> = {
  resistor: 'M-30 0h8l4-9 8 18 8-18 8 18 8-18 8 18 4-9h4',
  dc: 'M-30 0h23m0-17v34m14-10V-7m0 7h23',
  ac: 'M-30 0h12m36 0h12M-18 0a18 18 0 1 0 36 0a18 18 0 1 0-36 0m9 0q4-10 9 0t9 0',
  capacitor: 'M-30 0h24m0-17v34M6-17v34m0-17h24',
  switch: 'M-30 0h10m40 0h10M-20 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M-14-2l27-14',
  diode: 'M-30 0h18m0-12v24L9 0zM9-12v24m0-12h21',
  zener: 'M30 0H12m0-12v24L-9 0zM-14-12h5v24h5m-5-12h-21',
  nand: 'M-30-13h11m-11 26h11m0-33v40h15a20 20 0 0 0 0-40zM16 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0m8 0h6',
  xor: 'M-30-13h10m-10 26h10m-6-33q16 20 0 40m7-40q15 0 27 5q12 6 18 15q-6 9-18 15q-12 5-27 5q16-20 0-40M26 0h4',
  'logic-input': 'M4 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0m16 0h10',
  schottky: 'M-30 0h18m0-12v24L9 0zM5-12h4v24h4M9 0h21',
  potentiometer: 'M-30 0h8l4-9 8 18 8-18 8 18 8-18 8 18 4-9h4M0-28v16m-5-5 5 5 5-5',
  'polar-capacitor': 'M-30 0h24m0-17v34M10-17q-12 17 0 34m-6-17h26M-22-16h9m-4.5-4.5v9',
  instrumentation: 'M-23-22v44L25 0zM-32-9h9m-9 18h9M25 0h7m-48-9h8m-4-4v8m-4 14h8M-7 15v12',
  'flip-flop': 'M-19-21h38v42h-38zM-31-9h12m-12 18h12m0-5 6 5-6 5M19-9h12M19 9h5m0 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  schmitt: 'M-21-19v38L22 0zM-31 0h10M22 0h10M-15 5h8v-10h9m-15 1v9m10-10v9',
  opto: 'M-24-20h48v40h-48zM-30-12h14v5m-5 0h10l-5 9zM-21 2h10m-5 0v10h-14M5 0h5m0-7v14m0-5 8 10h12m-20-14 8-10h12M-8-10l8 3m-4-5 4 5-6 1M-8-2l8 3m-4-5 4 5-6 1',
  contactor: 'M-29-17h11v-6h18v12h-18v-6m18 0h28M-29 4h17m24 0h16m-24-8-16 8M-29 17h17m24 0h16m-24-8-16 8M-3-10v24',
  ssr: 'M-21-22h42v44h-42zM-30-10h9m-9 20h9m42-20h9m-9 20h9M-14-10v20m-4-11h8m-8 3 8 0-4 6zM2-7h12m-12 8 12 0m-9-8 7 8-7 8',
  'current-loop': 'M-30 0h12m36 0h12M-18 0a18 18 0 1 0 36 0a18 18 0 1 0-36 0m8 0h16m-6-5 6 5-6 5',
  led: 'M-30 0h18m0-12v24L9 0zM9-12v24m0-12h21M0-15l10-10m-6 0h6v6m4 4 10-10m-6 0h6v6',
  mosfet: 'M-30 0h12v-10h11m-11 22v-7h11m0-20v9m0 1v9m0 1v9m7-28v28m0 0v8h16m-23-10h25v-12h12m-12 0v-10H-7m8 20-5 4 5 4',
  bjt: 'M-29 0h20m0-14v28m0-9L10 21h15m-34-26L10-21h15m-18 32 3 10-10-3',
  igbt: 'M-28 0h13m0-13v26m6-29v32m0-23 20-14h17m-37 28 20 14h17m-21-10 4 10-10-3',
  chip: 'M-23-22v44L22 0zM-32-10h9m-9 20h9M22 0h10M-17-10h8m-4-4v8m-4 16h8',
  thermistor: 'M-30 0h8v-9h44V9h-44V0m44 0h8m-44 15h7L16-15',
  relay: 'M-28-13h7v-10h42v20h-42v-10m42 0h7M-28 14h10m36 0h10m-46 0L13 3M0-3v7',
  inductor: 'M-30 0h6a6 8 0 0 1 12 0a6 8 0 0 1 12 0a6 8 0 0 1 12 0a6 8 0 0 1 12 0h6',
}
export function Symbol({ kind, closed = false }: { kind: PartSymbol; closed?: boolean }) {
  if (kind === 'mosfet') return <g transform="rotate(-90)">
    <path d="M0-30v12h-9v6m9 42V18h-9v-6m0-28v7m0 5v8m0 5v7m-6-28v24m0 0h-15m21-12H0v18m-5-15-4-3 4-3" />
  </g>
  return <path d={kind === 'switch' && closed ? paths.switch.replace('M-14-2l27-14', 'M-14 0h28') : paths[kind]} />
}
export function SymbolPreview({ kind }: { kind: PartSymbol }) {
  const { t } = useLanguage()
  return <svg viewBox="0 0 112 76" role="img" aria-label={t('Circuit symbol')}><g className="symbol-stroke" transform="translate(56 38)"><Symbol kind={kind} /></g></svg>
}
