import { getCurrentUser } from '@/lib/auth'

// Lets the (client-side) site header show who's signed in without making every page dynamic.
export async function GET() {
  const user = await getCurrentUser()
  return Response.json(
    { user: user && { username: user.username, displayName: user.displayName, isAdmin: user.role === 'admin' } },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
