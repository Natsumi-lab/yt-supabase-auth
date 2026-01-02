'use client'

import { useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import Loading from '@/app/loading'
import Image from 'next/image'
import * as z from 'zod'

// バリデーション
const schema = z.object({
  email: z.string().email('メールアドレスを入力してください'),
  password: z.string().min(6, '6文字以上入力してください'),
})
type Schema = z.infer<typeof schema>

// Supabase（Client）
const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

const Login = () => {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<string>('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Schema>({
    resolver: zodResolver(schema),
  })

  const onSubmit: SubmitHandler<Schema> = async (data) => {
    setIsLoading(true)
    setMessage('')

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      })

      if (error) {
        setMessage(error.message)
        return
      }

      router.push('/')
      router.refresh()
    } catch {
      setMessage('予期しないエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative">
      {/* 中央寄せ：画像のように余白が広く、上の方にフォーム */}
      <div className="mx-auto w-full max-w-screen-sm px-4 pt-16">
        <h1 className="text-center text-lg font-bold tracking-wide">ログイン</h1>

        {/* フォーム本体（カード無し・フラット） */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mx-auto mt-8 w-full max-w-xs space-y-3"
        >
          {/* メッセージ（画像では控えめ） */}
          {message && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-center text-sm text-red-600">
              {message}
            </div>
          )}

          {/* Email：ラベルなし、プレースホルダー中心 */}
          <div>
            <input
              type="email"
              placeholder="メールアドレス"
              {...register('email')}
              className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 placeholder:text-gray-300 shadow-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
            {errors.email && (
              <p className="mt-1 text-center text-xs text-red-500">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <input
              type="password"
              placeholder="パスワード"
              {...register('password')}
              className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 placeholder:text-gray-300 shadow-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
            {errors.password && (
              <p className="mt-1 text-center text-xs text-red-500">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Button：画像のようなピル型 */}
          <button
            type="submit"
            disabled={isLoading}
            className="mt-2 w-full rounded-full bg-sky-500 py-2 text-sm font-bold text-white shadow-sm hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <span className="inline-flex items-center justify-center">
                <Loading />
              </span>
            ) : (
              'ログイン'
            )}
          </button>

          {/* Links：中央寄せ、控えめ */}
          <div className="pt-2 text-center text-xs text-gray-500">
            <Link
              href="/auth/reset-password"
              className="hover:text-gray-700"
            >
              パスワードを忘れた方はこちら
            </Link>
          </div>

          <div className="text-center text-xs text-gray-500">
            <Link
              href="/auth/signup"
              className="hover:text-gray-700"
            >
              アカウントを作成する
            </Link>
          </div>
        </form>
      </div>

      {/* 右下ロゴ（画像の黄色いバッジを想定） */}
      <div className="fixed bottom-4 right-4">
        <Image
          src="/fullstack-logo.png"
          alt="FULL STACK"
          width={64}
          height={64}
          className="select-none"
          priority
        />
      </div>
    </div>
  )
}

export default Login
