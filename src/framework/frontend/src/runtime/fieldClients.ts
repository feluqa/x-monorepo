import type { ComponentType } from 'react'
import type { WireNode } from './contract'

export type FieldClientProps = {
  node: WireNode
  name: string
  value: unknown
  disabled: boolean
  required: boolean
  error?: string
  setValue: (value: unknown) => void
}

const fieldClients = new Map<string, ComponentType<FieldClientProps>>()

// Register the React renderer for an application field kind in the app entry.
export function registerFieldRenderer(kind: string, component: ComponentType<FieldClientProps>) {
  if (!kind || fieldClients.has(kind)) throw new Error(`Duplicate or empty field kind: ${kind}`)
  fieldClients.set(kind, component)
}

export function getFieldRenderer(kind: string) {
  return fieldClients.get(kind)
}
