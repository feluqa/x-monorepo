import type { Condition } from './conditions'

export type WireNode = {
  kind: string
  name?: string
  options?: Record<string, any>
  meta?: {
    [key: string]: unknown
    id?: string
    hidden?: boolean
    disabled?: boolean
    hiddenIf?: Condition
    disabledIf?: Condition
    requiredIf?: Condition
    omitIf?: Condition
    methods?: Record<string, 'read' | 'write'>
  }
}

export type FormData = Record<string, any>
export type FormErrors = Record<string, string>
export type JSONFormErrors = Record<string, string[]>

export type PanelPageProps = {
  title?: string
  subtitle?: string
  slug?: string
  structure?: WireNode
  methodsURL: string
  pagePath: string
  data?: Record<string, FormData>
  errors?: FormErrors
  feluqa?: { apiBase?: string; brand?: string | null; nav?: unknown[] }
}

export type Choice = { value: string | number; label: string }
export type ComponentMethodRequest = { component: string[]; method: string; arguments: Record<string, unknown> }
export type ComponentMethodResponse = { result: unknown; state?: Record<string, unknown> }
export type SelectOptionsResponse = { options: Choice[] }

export function nodeIdentity(node: WireNode, index: number) {
  return node.meta?.id ?? `${node.kind}:${node.name ?? index}`
}
