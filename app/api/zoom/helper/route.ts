import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams
  const zoomJSLib = p.get('zoomJSLib')
    ? atob(p.get('zoomJSLib')!)
    : 'https://source.zoom.us/5.1.4/lib'
  const title = p.get('title') ? atob(p.get('title')!) : ''

  // The SDK creates this iframe and expects its own bundle to be loaded here.
  // When the SDK bundle initialises on this page it reads the URL parameters
  // (type, url, …) and renders the captcha component itself — zoom.us must
  // not be iframed directly (it sends X-Frame-Options: SAMEORIGIN).
  // Derive the SDK bundle URL from the lib path: .../5.1.4/lib → .../5.1.4/zoom-meeting-5.1.4.min.js
  const sdkBase = zoomJSLib.replace(/\/lib$/, '')
  const sdkVersion = sdkBase.split('/').pop() ?? '5.1.4'

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
* { box-sizing: border-box; }
html, body, #zmmtg-root { height: 100%; margin: 0; padding: 0; }
</style>
</head>
<body>
<div id="zmmtg-root"></div>
<script src="${zoomJSLib}/vendor/react.min.js"></script>
<script src="${zoomJSLib}/vendor/react-dom.min.js"></script>
<script src="${zoomJSLib}/vendor/redux.min.js"></script>
<script src="${zoomJSLib}/vendor/redux-thunk.min.js"></script>
<script src="${sdkBase}/zoom-meeting-${sdkVersion}.min.js"></script>
</body>
</html>`

  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}
