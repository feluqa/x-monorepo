import React from 'react'
import { createRoot } from 'react-dom/client'
import { StructureRenderer } from '../../src/runtime/Renderer'
import type { WireNode } from '../../src/runtime/contract'
import { registerFieldRenderer, type FieldClientProps } from '../../src/runtime/fieldClients'
import { useComponentMethod } from '../../src/runtime/componentMethods'

registerFieldRenderer('quoteSuggestion', function QuoteSuggestion({ node }: FieldClientProps) {
  const invoke = useComponentMethod(node)
  return <button type="button" onClick={() => { void invoke('suggest') }}>Suggest company</button>
})

const business = { op: 'eq', field: 'customer_type', value: 'business' } as const
const structure: WireNode = {
  kind: 'form', name: 'quote',
  options: { children: [
    { kind: 'select', name: 'customer_type', options: { label: 'Customer type', options: [
      { value: 'person', label: 'Person' }, { value: 'business', label: 'Business' },
    ] } },
    { kind: 'text', name: 'company', options: { label: 'Company' }, meta: {
      hiddenIf: { op: 'not', cond: business }, requiredIf: business,
    } },
    { kind: 'select', name: 'account', options: { label: 'Account', async: true, dependsOn: ['customer_type'] } },
    { kind: 'text', name: 'currency', options: { label: 'Currency' }, meta: { disabled: true } },
    { kind: 'quoteSuggestion', name: 'suggestion', meta: { methods: { suggest: 'write' } } },
    { kind: 'action', name: 'review', options: { label: 'Review quote', spec: { type: 'server' } } },
    { kind: 'repeater', name: 'lines', options: { label: 'Lines', fields: [
      { kind: 'text', name: 'product', options: { label: 'Product', required: true } },
    ] } },
  ] },
}
createRoot(document.getElementById('root')!).render(
  <StructureRenderer structure={structure} methodsURL="/quote" pagePath="/quote" data={{ quote: {
    customer_type: 'person', currency: 'MAD', lines: [{ product: 'One' }, { product: 'Two' }],
  } }} />,
)
