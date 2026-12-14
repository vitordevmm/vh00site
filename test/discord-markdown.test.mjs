import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DiscordMarkdown } from '../src/components/ui/DiscordMarkdown.tsx'

function preview(content) {
  return renderToStaticMarkup(React.createElement(DiscordMarkdown, {
    content,
    channels: [{ id: '1581909743381782611', name: 'regras' }],
  }))
}

test('menção de canal mostra o nome, não o código', () => {
  const html = preview('Leia as regras em <#1581909743381782611>')
  assert.match(html, /#regras/)
  assert.doesNotMatch(html, /&lt;#1581909743381782611&gt;/)
})

test('prévia renderiza Markdown do Discord e listas sem HTML cru', () => {
  const html = preview('**forte** *itálico* __sublinhado__ ~~riscado~~\n- primeiro\n- segundo\n`código`')
  assert.match(html, /<strong>forte<\/strong>/)
  assert.match(html, /<em>/)
  assert.match(html, /<u>/)
  assert.match(html, /<s>/)
  assert.match(html, /<ul>/)
  assert.match(html, /<code>/)
})

test('texto com aparência de HTML permanece escapado', () => {
  const html = preview('<script>alert(1)</script>')
  assert.doesNotMatch(html, /<script>/)
})

test('títulos, citação, spoiler e link aparecem formatados', () => {
  const html = preview('## Regras\n> Leia antes\n||oculto|| [site](https://example.com)')
  assert.match(html, /<h2>Regras<\/h2>/)
  assert.match(html, /<blockquote>/)
  assert.match(html, /discord-md-spoiler/)
  assert.match(html, /href="https:\/\/example.com\/"/)
})
