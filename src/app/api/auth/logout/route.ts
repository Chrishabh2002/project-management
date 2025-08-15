import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    // Get session token from cookie
    const sessionToken = request.cookies.get('session-token')?.value

    if (sessionToken) {
      // Delete session from database
      await db.session.delete({
        where: { sessionToken }
      })
    }

    // Create response to clear cookie
    const response = NextResponse.json({
      message: "Logout successful"
    }, { status: 200 })

    // Clear the session cookie
    response.cookies.delete('session-token')

    return response

  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}