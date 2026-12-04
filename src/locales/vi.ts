import { contentVi } from './content.vi'
import { interfaceVi } from './interface.vi'
import { partsVi } from './parts.vi'
import { electronicsVi } from './electronics.vi'
import { analysisVi } from './analysis.vi'

export const vi: Readonly<Record<string, string>> = { ...interfaceVi, ...contentVi, ...partsVi, ...electronicsVi, ...analysisVi }
