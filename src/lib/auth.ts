import { NextRequest, NextResponse } from 'next/server'
import { db } from './db'

export async function getCurrentUser(request: NextRequest) {
  try {
    // Get session token from cookie
    const sessionToken = request.cookies.get('session-token')?.value

    if (!sessionToken) {
      return null
    }

    // Find session
    const session = await db.session.findUnique({
      where: { sessionToken },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            avatar: true,
            createdAt: true,
          }
        }
      }
    })

    if (!session || session.expires < new Date()) {
      // Session not found or expired
      return null
    }

    return session.user

  } catch (error) {
    console.error('Auth error:', error)
    return null
  }
}

export function requireAuth(request: NextRequest) {
  const user = getCurrentUser(request)
  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  return user
}

export function withAuth(handler: (request: NextRequest, user: any) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    const user = requireAuth(request)
    if (user instanceof NextResponse) {
      return user
    }
    return handler(request, user)
  }
}