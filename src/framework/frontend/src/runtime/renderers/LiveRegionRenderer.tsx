import React, { useContext, useEffect, useState } from 'react'
import { callComponentMethod } from '../componentMethods'
import { readPath } from '../conditions'
import { nodeIdentity, type WireNode } from '../contract'
import { FormContext, FormScopeContext, PageContext } from '../contexts'

export function LiveRegionRenderer({ node, renderNode }: {
  node: WireNode
  renderNode: (node: WireNode) => React.ReactNode
}) {
  const form = useContext(FormContext)
  const scope = useContext(FormScopeContext)
  const page = useContext(PageContext)
  const [response, setResponse] = useState<{ key: string; nodes: WireNode[] }>()
  const state = scope?.data ?? form?.data
  const deps: string[] = node.options?.dependsOn ?? []
  const key = JSON.stringify(Object.fromEntries(deps.map((name) => [name, readPath(state, name)])))
  const address = form && node.name ? JSON.stringify(['form', form.name, ...(scope?.fieldPath ?? []), node.name]) : ''
  useEffect(() => {
    if (!address || !page.methodsURL || deps.length === 0) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const { result } = await callComponentMethod<{ nodes: WireNode[] }>(
          page.methodsURL, JSON.parse(address), 'render', { deps: JSON.parse(key) }, controller.signal,
        )
        if (!controller.signal.aborted) setResponse({ key, nodes: result.nodes })
      } catch {
        if (!controller.signal.aborted) setResponse(undefined)
      }
    }, 120)
    return () => { clearTimeout(timer); controller.abort() }
  }, [address, deps.length, key, page.methodsURL])
  const nodes: WireNode[] = response?.key === key ? response.nodes : node.options?.initial ?? []
  return <div aria-live="polite">{nodes.map((child, i) => <React.Fragment key={nodeIdentity(child, i)}>{renderNode(child)}</React.Fragment>)}</div>
}
