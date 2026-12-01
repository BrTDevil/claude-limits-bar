import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Ctx, Limit } from '../types'

const limits = atom({ plugin: 'limits-bar', key: 'limits' } as const, [] as Limit[])
const ctx = atom({ plugin: 'limits-bar', key: 'ctx' } as const, null as Ctx | null)

function k(n: number): string {
  return n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`
}

async function thresholdOf($: any): Promise<number | null> {
  try {
    const u = await $.session.usage({ breakdown: 'summary' })
    const b = u.context.breakdown
    return b && b.isAutoCompactEnabled && b.autoCompactThreshold ? b.autoCompactThreshold : null
  } catch {
    return null
  }
}

async function saveCtx($: any, c: { tokens?: number; window: number }) {
  const prev = await read($, ctx)
  const threshold = prev && prev.window === c.window && prev.threshold ? prev.threshold : await thresholdOf($)
  await update($, ctx, () => ({ tokens: c.tokens ?? null, window: c.window, threshold }))
}

const WIDTH = 10

function colorFor(p: number): string {
  if (p >= 90) return 'red'
  if (p >= 70) return 'yellow'
  return 'green'
}

function resetIn(iso: string | undefined, now: number): string {
  if (!iso) return ''
  const ms = Date.parse(iso) - now
  if (!Number.isFinite(ms) || ms <= 0) return ''
  const min = Math.round(ms / 60000)
  const d = Math.floor(min / 1440)
  const h = Math.floor((min % 1440) / 60)
  const m = min % 60
  if (d > 0) return ` ${d}z${h}h`
  if (h > 0) return ` ${h}h${m}m`
  return ` ${m}m`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    const u = await $.session.usage()
    if (u.rateLimits.length) await update($, limits, () => u.rateLimits.map(l => ({ ...l })))
    await saveCtx($, u.context)
    return r
  })

  on('session.measure', async ($, e, next) => {
    if (e.rateLimits.length) await update($, limits, () => e.rateLimits.map(l => ({ ...l })))
    if (e.changed.includes('context')) await saveCtx($, e.context)
    return next(e)
  })

  on('ui.render', { component: 'SessionMode' }, async ($, e, next) => {
    const list = await read($, limits)
    const five = list.find(l => l.kind === 'five_hour')
    const week = list.find(l => l.kind === 'seven_day')
    const c = await read($, ctx)
    if (!five && !week && !c) return next(e)

    const now = await $.clock.now()
    const { Box, Text } = $.ui.resolve(e)

    const bar = (label: string, l: Limit | undefined) => {
      if (!l) return null
      const p = Math.max(0, Math.min(100, l.percentUsed))
      const filled = Math.round((p / 100) * WIDTH)
      const c = colorFor(p)
      return (
        <Text key={label}>
          <Text dimColor>{label} </Text>
          <Text color={c}>{'█'.repeat(filled)}</Text>
          <Text dimColor>{'░'.repeat(WIDTH - filled)}</Text>
          <Text color={c}> {Math.round(p)}%</Text>
          <Text dimColor>{resetIn(l.resetsAt, now)}</Text>
        </Text>
      )
    }

    const ctxPart = () => {
      if (!c) return null
      const used = c.tokens ?? 0
      const limit = c.threshold ?? c.window
      const p = Math.max(0, Math.min(100, (used / limit) * 100))
      const filled = Math.round((p / 100) * WIDTH)
      const col = colorFor(p)
      const left = Math.max(0, limit - used)
      return (
        <Text key="ctx">
          <Text dimColor>ctx </Text>
          <Text color={col}>{'█'.repeat(filled)}</Text>
          <Text dimColor>{'░'.repeat(WIDTH - filled)}</Text>
          <Text color={col}> {Math.round(p)}%</Text>
          <Text dimColor> {k(used)}/{k(c.window)}</Text>
          <Text dimColor>{c.threshold ? ` compact -${k(left)}` : ' (compact off)'}</Text>
        </Text>
      )
    }

    const modes = e.props.modes.join(' & ')

    return (
      <Box flexDirection="row">
        <Text>
          {modes ? <Text dimColor>{modes} · </Text> : null}
          {bar('5h', five)}
          {five && week ? <Text dimColor>  </Text> : null}
          {bar('săpt', week)}
          {c && (five || week) ? <Text dimColor>  </Text> : null}
          {ctxPart()}
        </Text>
      </Box>
    )
  })
}
