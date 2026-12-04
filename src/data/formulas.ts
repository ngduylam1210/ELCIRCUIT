import type { CircuitId, Subject } from '../simulation/circuits.ts'
import { logicOutput, pwmRms, rcGain, rcPole, rlCurrent } from '../simulation/electronicsMath.ts'

type Copy = { en: string; vi: string }
export type FormulaInput = { symbol: string; unit: string; initial: number; min: number; max: number; integer?: boolean }
export type Formula = {
  id: string; subject: Subject; title: Copy; equation: string; note: Copy;
  inputs: FormulaInput[]; result: string; unit: string; calculate: (...values: number[]) => number;
  circuit?: CircuitId; source?: string;
}
const input = (symbol: string, unit: string, initial: number, min = 0, max = 1e6): FormulaInput => ({ symbol, unit, initial, min, max })
const resistor = (symbol: string, initial: number) => input(symbol, 'Ω', initial, 0.001)
const volt = (symbol: string, initial: number) => input(symbol, 'V', initial, -10000, 10000)
const bit = (symbol: string, initial: number) => ({ ...input(symbol, '', initial, 0, 1), integer: true })
const k = 'https://openstax.org/books/university-physics-volume-2/pages/10-3-kirchhoffs-rules'
const rc = 'https://wiki.analog.com/university/courses/electronics/lp_hp_filters'

export const formulas: Formula[] = [
  { id: 'ohm-law', subject: 'basic', title: { en: 'Ohm’s law', vi: 'Định luật Ohm' }, equation: 'I = V / R', circuit: 'series',
    note: { en: 'V is the voltage across an ohmic resistor. The sign of I follows the reference polarity.', vi: 'V là điện áp hai đầu điện trở thuần. Dấu của I phụ thuộc vào chiều điện áp tham chiếu.' },
    inputs: [volt('V', 12), resistor('R', 1000)], result: 'I', unit: 'mA', calculate: (v, r) => 1000 * v / r },
  { id: 'kcl', subject: 'basic', title: { en: 'Kirchhoff’s current law', vi: 'Định luật Kirchhoff về dòng điện' }, equation: 'Σ Iᵢₙ = Σ Iₒᵤₜ  →  I₃ = I₁ − I₂', circuit: 'parallel', source: k,
    note: { en: 'I₁ enters the node; I₂ and I₃ leave. A negative I₃ means that branch actually carries current into the node.', vi: 'I₁ đi vào nút; I₂ và I₃ đi ra. I₃ âm nghĩa là dòng nhánh đó thực tế đi vào nút.' },
    inputs: [input('I₁', 'mA', 18), input('I₂', 'mA', 7)], result: 'I₃', unit: 'mA', calculate: (i1, i2) => i1 - i2 },
  { id: 'kvl', subject: 'basic', title: { en: 'Kirchhoff’s voltage law', vi: 'Định luật Kirchhoff về điện áp' }, equation: 'Σ ΔV = 0  →  V₂ = Vₛ − V₁', circuit: 'series', source: k,
    note: { en: 'Use a DC loop with one voltage rise Vₛ and two drops V₁ and V₂. A negative drop signals a rise in the chosen traversal direction.', vi: 'Xét vòng DC có một độ tăng áp Vₛ và hai sụt áp V₁, V₂. Sụt áp âm biểu thị tăng áp theo chiều đi đã chọn.' },
    inputs: [volt('Vₛ', 12), volt('V₁', 4.5)], result: 'V₂', unit: 'V', calculate: (v, v1) => v - v1 },
  { id: 'resistor-power', subject: 'basic', title: { en: 'DC resistor power', vi: 'Công suất trên điện trở DC' }, equation: 'P = VI = I²R = V²/R', circuit: 'series',
    note: { en: 'Use voltage across the resistor, not necessarily the full supply voltage. The output is the dissipated power.', vi: 'Dùng điện áp hai đầu điện trở. Kết quả là công suất tiêu tán trên điện trở đó.' },
    inputs: [volt('V', 5), resistor('R', 250)], result: 'P', unit: 'W', calculate: (v, r) => v * v / r },
  { id: 'parallel-r', subject: 'basic', title: { en: 'Two resistors in parallel', vi: 'Hai điện trở song song' }, equation: 'Rₑq = (R₁R₂)/(R₁ + R₂)', circuit: 'parallel',
    note: { en: 'Both resistors connect to the same two nodes. Use positive resistance values.', vi: 'Hai điện trở nối vào cùng một cặp nút. Dùng giá trị điện trở dương.' },
    inputs: [resistor('R₁', 1000), resistor('R₂', 2000)], result: 'Rₑq', unit: 'Ω', calculate: (r1, r2) => r1 * r2 / (r1 + r2) },
  { id: 'zener-current', subject: 'basic', title: { en: 'Zener shunt current', vi: 'Dòng qua điốt Zener ổn áp' }, equation: 'Iᶻ = max[0, (Vᵢₙ − Vᶻ)/Rₛ − Vᶻ/Rₗ]', circuit: 'zener',
    note: { en: 'Rₛ limits current and Rₗ is the parallel load. Zero current means the circuit cannot sustain reverse breakdown at the setpoint.', vi: 'Rₛ là điện trở hạn dòng, Rₗ là tải song song. Kết quả bằng 0 nghĩa là mạch không duy trì được đánh thủng ngược tại mức Vᶻ.' },
    inputs: [input('Vᵢₙ', 'V', 12), input('Vᶻ', 'V', 5.1), resistor('Rₛ', 330), resistor('Rₗ', 1000)], result: 'Iᶻ', unit: 'mA', calculate: (v, vz, rs, rl) => Math.max(0, 1000 * ((v - vz) / rs - vz / rl)) },
  { id: 'rc-pole', subject: 'analog', title: { en: 'RC cutoff frequency', vi: 'Tần số cắt bộ lọc RC' }, equation: 'f꜀ = 1/(2πRC)', circuit: 'low-pass', source: rc,
    note: { en: 'For an ideal unloaded first-order RC filter, cutoff is the −3 dB point. C is entered in µF.', vi: 'Với bộ lọc RC bậc một lý tưởng không tải, tần số cắt là điểm −3 dB. Nhập C theo µF.' },
    inputs: [resistor('R', 1000), input('C', 'µF', 10, 0.001)], result: 'f꜀', unit: 'Hz', calculate: (r, c) => rcPole(r, c * 1e-6) },
  { id: 'rc-gain', subject: 'analog', title: { en: 'RC low-pass gain', vi: 'Độ lợi bộ lọc thông thấp RC' }, equation: '|H(f)| = 1/√[1 + (f/f꜀)²]', circuit: 'low-pass', source: rc,
    note: { en: 'The result is the output-to-input voltage amplitude ratio for sinusoidal steady state, with the output across the capacitor.', vi: 'Kết quả là tỷ số biên độ điện áp ra/vào ở trạng thái xác lập hình sin, với đầu ra lấy trên tụ.' },
    inputs: [input('f', 'Hz', 100), input('f꜀', 'Hz', 15.915, 0.001)], result: '|H|', unit: 'V/V', calculate: (f, fc) => rcGain(f, 1, 1 / (2 * Math.PI * fc)) },
  { id: 'op-amp-gain', subject: 'analog', title: { en: 'Non-inverting op-amp gain', vi: 'Độ lợi op-amp không đảo' }, equation: 'Aᵥ = 1 + Rꜰ/Rɢ',
    note: { en: 'Rꜰ returns the output to the inverting input and Rɢ connects that input to the reference. Assumes linear operation with negative feedback.', vi: 'Rꜰ nối đầu ra về đầu đảo; Rɢ nối đầu đó với điểm tham chiếu. Giả sử op-amp làm việc tuyến tính với hồi tiếp âm.' },
    inputs: [resistor('Rꜰ', 9000), resistor('Rɢ', 1000)], result: 'Aᵥ', unit: 'V/V', calculate: (rf, rg) => 1 + rf / rg },
  { id: 'voltage-db', subject: 'analog', title: { en: 'Voltage gain in decibels', vi: 'Độ lợi điện áp theo decibel' }, equation: 'Gᵥ(dB) = 20 log₁₀(|Vₒ/Vᵢ|)',
    note: { en: 'Input and output must use the same amplitude convention, such as both RMS. Enter the positive ratio magnitude.', vi: 'Điện áp ra và vào phải dùng cùng quy ước biên độ, ví dụ cùng là RMS. Nhập độ lớn tỷ số dương.' },
    inputs: [input('|Vₒ/Vᵢ|', 'V/V', 0.7071068, 0.000001)], result: 'Gᵥ', unit: 'dB', calculate: ratio => 20 * Math.log10(ratio) },
  { id: 'nand-law', subject: 'digital', title: { en: 'Two-input NAND', vi: 'Cổng NAND hai đầu vào' }, equation: 'Y = ¬(A ∧ B)', circuit: 'nand',
    note: { en: 'Y is 0 only if A and B are both 1.', vi: 'Y chỉ bằng 0 khi A và B cùng bằng 1.' },
    inputs: [bit('A', 1), bit('B', 1)], result: 'Y', unit: '', calculate: (a, b) => Number(logicOutput('nand', Boolean(a), Boolean(b))) },
  { id: 'xor-law', subject: 'digital', title: { en: 'Two-input XOR', vi: 'Cổng XOR hai đầu vào' }, equation: 'Y = A ⊕ B = (¬A ∧ B) ∨ (A ∧ ¬B)', circuit: 'xor',
    note: { en: 'Y is 1 when exactly one input is high.', vi: 'Y bằng 1 khi đúng một đầu vào ở mức cao.' },
    inputs: [bit('A', 1), bit('B', 0)], result: 'Y', unit: '', calculate: (a, b) => Number(logicOutput('xor', Boolean(a), Boolean(b))) },
  { id: 'de-morgan', subject: 'digital', title: { en: 'De Morgan’s laws', vi: 'Định luật De Morgan' }, equation: '¬(A ∧ B) = ¬A ∨ ¬B;  ¬(A ∨ B) = ¬A ∧ ¬B', circuit: 'nand',
    note: { en: 'The calculator evaluates the first identity. Switch AND and OR when moving an inversion across the operation.', vi: 'Bộ tính kiểm tra đẳng thức thứ nhất. Khi phân phối phép phủ định vào trong, đổi AND thành OR hoặc ngược lại.' },
    inputs: [bit('A', 1), bit('B', 0)], result: '¬A ∨ ¬B', unit: '', calculate: (a, b) => Number(!a || !b) },
  { id: 'unsigned-range', subject: 'digital', title: { en: 'Unsigned binary range', vi: 'Miền giá trị nhị phân không dấu' }, equation: 'Nₘₐₓ = 2ⁿ − 1',
    note: { en: 'n is the bit count. An unsigned word starts at 0. This calculator supports up to 32 bits.', vi: 'n là số bit. Số không dấu bắt đầu từ 0. Bộ tính hỗ trợ tối đa 32 bit.' },
    inputs: [{ ...input('n', 'bit', 8, 1, 32), integer: true }], result: 'Nₘₐₓ', unit: '', calculate: n => 2 ** n - 1 },
  { id: 'pwm-voltage', subject: 'industrial', title: { en: 'PWM RMS voltage', vi: 'Điện áp hiệu dụng của PWM' }, equation: 'Vᵣₘₛ = Vₛ√D;  V̄ = VₛD', circuit: 'pwm',
    note: { en: 'Pulses alternate between zero and Vₛ. Convert duty cycle from percent to a fraction. Use RMS voltage to calculate resistor heating.', vi: 'Xung chuyển giữa 0 và Vₛ. Đổi độ rộng xung từ phần trăm sang tỷ lệ. Dùng điện áp hiệu dụng để tính công suất nhiệt trên điện trở.' },
    inputs: [input('Vₛ', 'V', 12), input('D', '%', 25, 0, 100)], result: 'Vᵣₘₛ', unit: 'V', calculate: (v, d) => pwmRms(v, d / 100) },
  { id: 'ideal-buck', subject: 'industrial', title: { en: 'Ideal buck conversion', vi: 'Bộ biến đổi buck lý tưởng' }, equation: 'Vₒ ≈ D × Vᵢₙ',
    note: { en: 'Use the steady-state, ideal continuous-conduction approximation. It does not predict ripple or behavior in discontinuous conduction.', vi: 'Dùng xấp xỉ xác lập khi dòng cuộn cảm liên tục và linh kiện lý tưởng. Công thức không dự đoán độ gợn hay chế độ dòng gián đoạn.' },
    inputs: [input('Vᵢₙ', 'V', 24), input('D', '%', 40, 0, 100)], result: 'Vₒ', unit: 'V', calculate: (v, duty) => v * duty / 100, source: 'https://www.ti.com/lit/an/slua928a/slua928a.pdf' },
  { id: 'rl-current', subject: 'industrial', title: { en: 'Current rise in a series RL circuit', vi: 'Dòng tăng trong mạch RL nối tiếp' }, equation: 'τ = L/R;  i(t) = (V/R)[1 − exp(−t/τ)]', circuit: 'rl',
    note: { en: 'Use a DC step and zero initial current. Enter inductance in mH and elapsed time in ms.', vi: 'Dùng bước điện áp DC và dòng ban đầu bằng 0. Nhập điện cảm theo mH, thời gian theo ms.' },
    inputs: [input('V', 'V', 12), resistor('R', 10), input('L', 'mH', 100, 0.001), input('t', 'ms', 10)], result: 'i(t)', unit: 'mA', calculate: (v, r, l, t) => 1000 * rlCurrent(v, r, l * 1e-3, t * 1e-3) },
  { id: 'current-loop', subject: 'industrial', title: { en: '4–20 mA signal scaling', vi: 'Quy đổi tín hiệu 4–20 mA' }, equation: 'x% = 100 × (Iₗₒₒₚ − 4 mA)/(16 mA)',
    note: { en: 'This is the fractional span of a linearly scaled transmitter. The input is limited to the nominal range.', vi: 'Kết quả là phần trăm dải đo của bộ truyền tuyến tính. Đầu vào giới hạn trong dải danh định.' },
    inputs: [input('Iₗₒₒₚ', 'mA', 12, 4, 20)], result: 'x', unit: '%', calculate: i => 100 * (i - 4) / 16, source: 'https://www.ti.com/lit/ta/sszta14/sszta14.pdf' },
]
