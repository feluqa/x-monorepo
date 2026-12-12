import { useContext } from 'react'
import type { ComponentMethodResponse, WireNode } from './contract'
import { FormContext, FormScopeContext, PageContext } from './contexts'
import { postJSON } from './jsonRequest'

export async function callComponentMethod<R>(
  url: string,
  component: string[],
  method: string,
  args: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<ComponentMethodResponse & { result: R }> {
  if (!url) throw new Error('The component is outside a Feluqa page.')
  const response = await postJSON(url, { component, method, arguments: args }, signal)
  const body = await response.json().catch(() => null)
  if (!response.ok || body === null) {
    throw new Error(body?.message ?? `Component method request failed (${response.status}).`)
  }
  return body
}

// Custom fields use the methods declared on their wire node. Writes join the
// form's queue and only apply returned state to the submitted revision.
export function useComponentMethod(node: WireNode) {
  const page = useContext(PageContext)
  const form = useContext(FormContext)
  const scope = useContext(FormScopeContext)
  return <R,>(method: string, args: Record<string, unknown> = {}, signal?: AbortSignal): Promise<R> => {
    const mode = node.meta?.methods?.[method]
    if (!mode || !form || !node.name) return Promise.reject(new Error('Unknown form component method.'))
    const component = ['form', form.name, ...(scope?.fieldPath ?? []), node.name]
    const send = (requestSignal?: AbortSignal) => callComponentMethod<R>(page.methodsURL, component, method, args, requestSignal)
    if (mode === 'write') return form.writeMethod(send)
    return send(signal).then((response) => response.result)
  }
}
