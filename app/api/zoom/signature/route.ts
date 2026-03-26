import 'server-only'

import { SignJWT } from 'jose'
import { NextRequest, NextResponse } from 'next/server'

async function generateSignature(meetingNumber: string, role: 0 | 1): Promise<string> {
  const sdkKey = process.env.ZOOM_SDK_KEY!
  const sdkSecret = process.env.ZOOM_SDK_SECRET!
  const iat = Math.round(Date.now() / 1000)
  const exp = iat + 60 * 60 * 2 // 2 hours

  return new SignJWT({ appKey: sdkKey, sdkKey, mn: meetingNumber, role, tokenExp: exp })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(iat)
    .setExpirationTime(exp)
    .sign(new TextEncoder().encode(sdkSecret))
}

export async function POST(req: NextRequest) {
  if (!process.env.ZOOM_SDK_KEY || !process.env.ZOOM_SDK_SECRET) {
    return NextResponse.json({ error: 'Zoom SDK credentials not configured' }, { status: 500 })
  }

  const { meetingNumber, role } = await req.json()
  if (!meetingNumber) {
    return NextResponse.json({ error: 'meetingNumber required' }, { status: 400 })
  }

  const signature = await generateSignature(String(meetingNumber), role ?? 0)
  return NextResponse.json({ signature })
}
