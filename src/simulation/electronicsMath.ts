export const rcPole = (resistance: number, capacitance: number) => 1 / (2 * Math.PI * resistance * capacitance)
export const rcGain = (frequency: number, resistance: number, capacitance: number) => 1 / Math.hypot(1, frequency / rcPole(resistance, capacitance))
export const rlCurrent = (voltage: number, resistance: number, inductance: number, time: number) =>
  -(voltage / resistance) * Math.expm1(-time * resistance / inductance)
export const logicOutput = (gate: 'nand' | 'xor', a: boolean, b: boolean) => gate === 'nand' ? !(a && b) : a !== b
export const pwmRms = (voltage: number, duty: number) => voltage * Math.sqrt(duty)
