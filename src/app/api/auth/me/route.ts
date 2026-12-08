import { getCurrentUser } from '@/lib/auth'
import { isStaff } from '@/lib/account-rules'

// Lets the (client-side) site header show who's signed in without making every page dynamic.
export async function GET() {
  const user = await getCurrentUser()
  return Response.json(
    {
      user: user && {
        username: user.username,
        displayName: user.displayName,
        isAdmin: user.role === 'admin',
        // Organisers get race control too, scoped to their own events.
        isStaff: isStaff(user),
      },
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
