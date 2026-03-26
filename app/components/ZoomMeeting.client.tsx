'use client'

import { useState } from 'react'

type State = 'idle' | 'loading' | 'joined' | 'error'

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = src
    script.onload = () => resolve()
    script.onerror = () => reject(new Error(`Failed to load: ${src}`))
    document.head.appendChild(script)
  })
}

type Props = {
  meetingNumber: string
  passcode: string
}

export function ZoomMeeting({ meetingNumber, passcode }: Props) {
  const [state, setState] = useState<State>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  function handleClose() {
    window.location.reload()
  }

  async function handleJoin() {
    setState('loading')
    setErrorMsg('')

    // Snapshot existing stylesheets so we can remove any Zoom adds on error
    const stylesBefore = new Set(
      Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(
        (l) => (l as HTMLLinkElement).href,
      ),
    )

    const removeZoomStyles = () => {
      document.querySelectorAll('link[rel="stylesheet"]').forEach((l) => {
        if (!stylesBefore.has((l as HTMLLinkElement).href)) l.remove()
      })
    }

    try {
      // Strip spaces/dashes — Zoom expects a plain numeric string
      const numericMeetingNumber = meetingNumber.replace(/\D/g, '')

      const sigRes = await fetch('/api/zoom/signature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meetingNumber: numericMeetingNumber, role: 0 }),
      })
      if (!sigRes.ok) throw new Error(`Signature request failed: ${sigRes.status}`)
      const { signature } = await sigRes.json()

      // Load the CDN-style bundle via script tags so the SDK reads window.React (React 18)
      // instead of the app's React 19. Must be strictly sequential — each depends on the previous.
      await loadScript('/react18.min.js')
      await loadScript('/react-dom18.min.js')
      await loadScript('/redux.min.js')
      await loadScript('/redux-thunk.min.js')
      await loadScript('/zoom-sdk.min.js')

      // Ensure #zmmtg-root exists in <body> — the SDK renders its full-page overlay here,
      // outside the React 19 root (#__next), so the two React versions never collide.
      let zmmtgRoot = document.getElementById('zmmtg-root')
      if (!zmmtgRoot) {
        zmmtgRoot = document.createElement('div')
        zmmtgRoot.id = 'zmmtg-root'
        document.body.appendChild(zmmtgRoot)
      }
      zmmtgRoot.style.display = 'block'

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ZoomMtg = (window as any).ZoomMtg
      // Tell the SDK where to load its WASM and AV worker files from.
      // Without this call the SDK has no lib path and fails to initialise
      // media devices, WebSocket, and SubtleCrypto.
      ZoomMtg.setZoomJSLib('https://source.zoom.us/5.1.4/lib', '/av')
      ZoomMtg.preLoadWasm()
      ZoomMtg.prepareWebSDK()

      await new Promise<void>((resolve, reject) => {
        ZoomMtg.init({
          leaveUrl: window.location.href,
          patchJsMedia: true,
          success: () => {
            ZoomMtg.join({
              signature,
              meetingNumber: numericMeetingNumber,
              userName: 'Demo User',
              passWord: passcode,
              userEmail: '',
              success: () => {
                setState('joined')
                resolve()
              },
              error: (e: unknown) => {
                const detail = JSON.stringify(e, Object.getOwnPropertyNames(e as object))
                reject(new Error(`join failed: ${detail}`))
              },
            })
          },
          error: (e: unknown) => {
            const detail = JSON.stringify(e, Object.getOwnPropertyNames(e as object))
            reject(new Error(`init failed: ${detail}`))
          },
        })
      })
    } catch (err) {
      console.error('[ZoomMeeting] join error:', err)
      removeZoomStyles()
      const zmmtgRoot = document.getElementById('zmmtg-root')
      if (zmmtgRoot) zmmtgRoot.style.display = 'none'
      setErrorMsg(err instanceof Error ? err.message : String(err))
      setState('error')
    }
  }

  return (
    <>
      {state === 'loading' && (
        <button
          onClick={handleClose}
          aria-label="Close meeting"
          style={{
            position: 'fixed',
            top: 16,
            right: 16,
            zIndex: 2147483647,
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: 'rgba(0,0,0,0.6)',
            color: '#fff',
            fontSize: 20,
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          ✕
        </button>
      )}

      {state === 'idle' && (
        <button
          onClick={handleJoin}
          className="w-full rounded bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Join Meeting
        </button>
      )}

      {state === 'loading' && (
        <p className="text-center text-gray-500">Connecting to Zoom...</p>
      )}

      {state === 'error' && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-red-600">Failed to join meeting. {errorMsg}</p>
          <button
            onClick={() => setState('idle')}
            className="w-full rounded border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-50"
          >
            Try again
          </button>
        </div>
      )}
    </>
  )
}
