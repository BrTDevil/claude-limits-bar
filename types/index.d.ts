export type Limit = { kind: string; percentUsed: number; resetsAt?: string }

export type Ctx = { tokens: number | null; window: number; threshold: number | null }

declare module 'claude-code' {
  interface PluginState {
    'limits-bar': { limits: Limit[]; ctx: Ctx | null }
  }
}
