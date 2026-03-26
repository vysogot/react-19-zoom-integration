'use client'

import { useState } from 'react'
import { ZoomMeeting } from './components/ZoomMeeting.client'

export default function Home() {
  const [meetingNumber, setMeetingNumber] = useState('')
  const [passcode, setPasscode] = useState('')
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (meetingNumber.trim()) setSubmitted(true)
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-8">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-md">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Join a Zoom Meeting</h1>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="meetingNumber" className="text-sm font-medium text-gray-700">
                Meeting Number
              </label>
              <input
                id="meetingNumber"
                type="text"
                placeholder="123 456 7890"
                value={meetingNumber}
                onChange={(e) => setMeetingNumber(e.target.value)}
                required
                className="rounded border border-gray-300 px-3 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="passcode" className="text-sm font-medium text-gray-700">
                Passcode
              </label>
              <input
                id="passcode"
                type="text"
                placeholder="Optional"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="rounded border border-gray-300 px-3 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              className="mt-2 rounded bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Join Meeting
            </button>
          </form>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-500">
              Meeting: <span className="font-mono font-medium text-gray-800">{meetingNumber}</span>
            </p>
            <ZoomMeeting meetingNumber={meetingNumber} passcode={passcode} />
            <button
              onClick={() => setSubmitted(false)}
              className="text-sm text-gray-400 hover:text-gray-600 underline"
            >
              Back
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
