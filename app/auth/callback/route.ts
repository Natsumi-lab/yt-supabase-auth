import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const origin = url.origin

  const code = url.searchParams.get('code')
  const token_hash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type') as
    | 'signup'
    | 'invite'
    | 'magiclink'
    | 'recovery'
    | 'email_change'
    | null

  const cookieStore = cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        },
      },
    }
  )

  try {
    // ✅ 1) code がある場合（PKCE）
    if (code) {
      await supabase.auth.exchangeCodeForSession(code)
      return NextResponse.redirect(`${origin}/auth/login`)
    }

    // ✅ 2) token_hash + type がある場合（メールリンク系）
    if (token_hash && type) {
      const { error } = await supabase.auth.verifyOtp({ token_hash, type })
      if (error) {
        return NextResponse.redirect(`${origin}/auth/login?error=otp`)
      }
      return NextResponse.redirect(`${origin}/auth/login`)
    }

    // どちらでもない
    return NextResponse.redirect(`${origin}/auth/login`)
  } catch {
    return NextResponse.redirect(`${origin}/auth/login?error=callback`)
  }
}
