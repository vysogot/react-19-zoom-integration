import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      // The Zoom SDK creates an iframe pointing to /helper.html for captcha verification.
      // We serve a minimal HTML page that loads the SDK from the Zoom CDN.
      { source: '/:path*/helper.html', destination: '/api/zoom/helper' },
    ]
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "connect-src 'self' https://zoom.us https://*.zoom.us wss://*.zoom.us https://*.cloudfront.net",
              // unsafe-eval: required by Zoom SDK (and Turbopack in dev)
              // blob: SDK spawns AV worker scripts as blob URLs
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://zoom.us https://*.zoom.us",
              "worker-src 'self' blob:",
              "media-src 'self' https://*.zoom.us",
              "style-src 'self' 'unsafe-inline' https://zoom.us https://*.zoom.us",
              "img-src 'self' data: blob:",
              // frame-src: SDK helper iframe points to /helper.html (self)
              "frame-src 'self' https://zoom.us https://*.zoom.us",
            ].join('; '),
          },
          // Required for SharedArrayBuffer — used by Zoom AV stack
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
      {
        // Zoom SDK requires SharedArrayBuffer (via COEP) on the page where the meeting runs
        source: '/',
        headers: [
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
        ],
      },
      {
        // The helper.html iframe loads source.zoom.us scripts which don't send CORP headers.
        // Must come after the '/' rule so it overrides COEP for helper routes.
        source: '/:path*/helper.html',
        headers: [
          { key: 'Cross-Origin-Embedder-Policy', value: 'unsafe-none' },
        ],
      },
    ]
  },
}

export default nextConfig
