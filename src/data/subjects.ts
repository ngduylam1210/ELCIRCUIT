import type { Subject } from '../simulation/circuits'

export const subjects: Record<Subject, { en: string; vi: string }> = {
  basic: { en: 'Basic electronics', vi: 'Điện tử cơ bản' },
  analog: { en: 'Analog electronics', vi: 'Điện tử tương tự' },
  digital: { en: 'Digital electronics', vi: 'Điện tử số' },
  industrial: { en: 'Industrial electronics', vi: 'Điện tử công nghiệp' },
}
