import { parse } from 'discord-markdown-parser'
import React from 'react'
import type { ReactNode } from 'react'

type NamedId = { id: string; name: string }
type MarkdownNode = { type: string; [key: string]: unknown }

export function DiscordMarkdown({ content, channels = [], roles = [] }: {
  content: string
  channels?: readonly NamedId[]
  roles?: readonly NamedId[]
}) {
  const channelNames = new Map(channels.map(channel => [channel.id, channel.name]))
  const roleNames = new Map(roles.map(role => [role.id, role.name]))

  function nodes(input: unknown): ReactNode {
    if (typeof input === 'string') return input
    if (!Array.isArray(input)) return null
    return input.map((item, index) => node(item as MarkdownNode, index))
  }

  function safeLink(target: unknown) {
    if (typeof target !== 'string') return null
    try { const url = new URL(target); return ['https:', 'http:'].includes(url.protocol) ? url.href : null }
    catch { return null }
  }

  function node(item: MarkdownNode, key: number): ReactNode {
    const inner = nodes(item.content)
    const id = typeof item.id === 'string' ? item.id : ''
    switch (item.type) {
      case 'text': return typeof item.content === 'string' ? item.content : inner
      case 'br': return <br key={key} />
      case 'strong': return <strong key={key}>{inner}</strong>
      case 'em': return <em key={key}>{inner}</em>
      case 'underline': return <u key={key}>{inner}</u>
      case 'strikethrough': return <s key={key}>{inner}</s>
      case 'spoiler': return <span className="discord-md-spoiler" key={key} tabIndex={0} aria-label="Texto oculto; selecione para revelar">{inner}</span>
      case 'heading': {
        const level = Math.min(3, Math.max(1, Number(item.level) || 1))
        const Tag = `h${level}` as 'h1' | 'h2' | 'h3'
        return <Tag key={key}>{inner}</Tag>
      }
      case 'blockQuote': return <blockquote key={key}>{inner}</blockquote>
      case 'inlineCode': return <code key={key}>{String(item.content ?? '')}</code>
      case 'codeBlock': return <pre key={key}><code>{String(item.content ?? '')}</code></pre>
      case 'channel': return <span key={key} className="discord-md-mention">#{channelNames.get(id) ?? id}</span>
      case 'role': return <span key={key} className="discord-md-mention">@{roleNames.get(id) ?? id}</span>
      case 'user': return <span key={key} className="discord-md-mention">@{id}</span>
      case 'everyone': return <span key={key} className="discord-md-mention">@everyone</span>
      case 'here': return <span key={key} className="discord-md-mention">@here</span>
      case 'emoji': return /^\d{17,20}$/.test(id) ? <img key={key} className="discord-md-emoji" src={`https://cdn.discordapp.com/emojis/${id}.${item.animated ? 'gif' : 'png'}?size=40`} alt={`:${String(item.name ?? 'emoji')}:`} /> : null
      case 'timestamp': {
        const date = new Date(Number(item.timestamp) * 1000)
        return <span key={key} className="discord-md-timestamp">{Number.isNaN(date.valueOf()) ? 'Data inválida' : date.toLocaleString('pt-BR')}</span>
      }
      case 'link':
      case 'url': {
        const href = safeLink(item.target)
        return href ? <a key={key} href={href} target="_blank" rel="noopener noreferrer">{inner || href}</a> : <span key={key}>{inner}</span>
      }
      default: return <span key={key}>{inner ?? (typeof item.content === 'string' ? item.content : '')}</span>
    }
  }

  function renderMarkdown(input: string) { return nodes(parse(input, 'extended')) }

  const lines = content.split(/\r?\n/)
  const blocks: ReactNode[] = []
  let normal: string[] = []
  let list: string[] = []
  let ordered = false
  let fenced = false

  function flushNormal() {
    if (normal.length) { blocks.push(<div key={`text-${blocks.length}`}>{renderMarkdown(normal.join('\n'))}</div>); normal = [] }
  }
  function flushList() {
    if (!list.length) return
    const items = list.map((text, index) => <li key={index}>{renderMarkdown(text)}</li>)
    blocks.push(ordered ? <ol key={`list-${blocks.length}`}>{items}</ol> : <ul key={`list-${blocks.length}`}>{items}</ul>)
    list = []
  }

  for (const line of lines) {
    const fence = /^\s*```/.test(line)
    const match = !fenced && !fence ? line.match(/^\s*([-*+]\s+|\d+\.\s+)(.+)$/) : null
    if (match) {
      const nextOrdered = /^\d/.test(match[1])
      if (list.length && nextOrdered !== ordered) flushList()
      flushNormal()
      ordered = nextOrdered
      list.push(match[2])
    } else {
      flushList()
      normal.push(line)
    }
    if (fence) fenced = !fenced
  }
  flushList()
  flushNormal()
  return React.createElement('div', { className: 'discord-markdown' }, blocks)
}
