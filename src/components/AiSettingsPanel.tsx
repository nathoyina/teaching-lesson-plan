import { DEFAULT_AI_SETTINGS } from '../constants'
import { useAppStore } from '../store/useAppStore'

export function AiSettingsPanel() {
  const aiSettings = useAppStore((s) => s.aiSettings)
  const setAiSettings = useAppStore((s) => s.setAiSettings)
  const isDev = import.meta.env.DEV

  return (
    <section className="mt-10 rounded-xl border border-slate-800 bg-slate-900/40 p-6">
      <h2 className="text-lg font-semibold text-slate-100">AI draft (Google Gemini)</h2>
      <p className="mt-1 text-sm text-slate-400">
        Generate first drafts for Engage, Explore, and Apply from the lesson editor. For local
        development, prefer the dev proxy so your key stays in{' '}
        <strong className="text-slate-300">encrypted</strong> <code className="text-slate-400">.env.enc</code>{' '}
        (via <code className="text-slate-400">@chainlink/env-enc</code>) or plaintext{' '}
        <code className="text-slate-400">.env.local</code>, not in the browser.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-300" htmlFor="ai-model">
            Model
          </label>
          <input
            id="ai-model"
            type="text"
            className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
            placeholder={DEFAULT_AI_SETTINGS.model}
            value={aiSettings.model}
            onChange={(e) => setAiSettings({ model: e.target.value })}
          />
          <p className="text-xs text-slate-500">
            Examples: <code className="text-slate-400">gemini-2.0-flash</code>,{' '}
            <code className="text-slate-400">gemini-1.5-flash</code>
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-300" htmlFor="ai-key">
            Gemini API key (optional if using dev proxy)
          </label>
          <input
            id="ai-key"
            type="password"
            autoComplete="off"
            className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
            placeholder="AIza…"
            value={aiSettings.geminiApiKey}
            onChange={(e) => setAiSettings({ geminiApiKey: e.target.value })}
          />
          <p className="text-xs text-amber-200/90">
            Stored in this browser’s local storage (not encrypted). For production, use a backend
            or the dev proxy + env-enc so the key never ships to the client.
          </p>
        </div>

        {isDev ? (
          <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              className="mt-1"
              checked={aiSettings.useDevProxy}
              onChange={(e) => setAiSettings({ useDevProxy: e.target.checked })}
            />
            <span>
              <strong className="text-slate-200">Use dev server proxy</strong> — requests go to{' '}
              <code className="text-slate-400">/gemini-api</code> and the key is added from{' '}
              <code className="text-slate-400">GEMINI_API_KEY</code> (from{' '}
              <code className="text-slate-400">.env.local</code> or decrypted{' '}
              <code className="text-slate-400">.env.enc</code> after{' '}
              <code className="text-slate-400">envEnc.config()</code> in Vite). Uncheck to paste a
              key above (browser only).
            </span>
          </label>
        ) : null}

        <p className="text-xs text-slate-500">
          Encrypt secrets at rest: run <code className="text-slate-400">npx env-enc set-pw</code> then{' '}
          <code className="text-slate-400">npx env-enc set</code> and add{' '}
          <code className="text-slate-400">GEMINI_API_KEY</code>. Set{' '}
          <code className="text-slate-400">ENV_ENC_PASSWORD</code> in your shell (or use the CLI
          session) so Vite can decrypt <code className="text-slate-400">.env.enc</code> on startup.
        </p>
      </div>
    </section>
  )
}
