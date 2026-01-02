'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createBrowserClient } from '@supabase/ssr'
import * as z from 'zod'

import Loading from '@/app/loading'
import type { Database } from '@/lib/database.types'

const schema = z.object({
  email: z.string().email({ message: 'メールアドレスの形式ではありません。' }),
})
type Schema = z.infer<typeof schema>

const Email = ({ email }: { email: string }) => {
  const router = useRouter()

  // ✅ Next.js 15: client側は createBrowserClient
  const supabase = useMemo(
    () =>
      createBrowserClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      ),
    []
  )

  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Schema>({
    defaultValues: { email: '' },
    resolver: zodResolver(schema),
  })

  // 送信
  const onSubmit: SubmitHandler<Schema> = async (data) => {
    setLoading(true)
    setMessage('')

    try {
      // ✅ 重要：確認リンクは /auth/callback に着地させる（code交換が必要）
      const redirectTo = `${location.origin}/auth/callback`

      const { data: updateData, error: updateUserError } =
        await supabase.auth.updateUser(
          { email: data.email },
          { emailRedirectTo: `${location.origin}/auth/callback` }
        )

      console.log('updateUser data:', updateData)
      console.log('updateUser error:', updateUserError)

      // エラーチェック
      if (updateUserError) {
        setMessage('エラーが発生しました。' + updateUserError.message)
        return
      }

      setMessage('確認用のURLを記載したメールを送信しました。メール内のリンクを開いて確定してください。')

      // ログアウト（メール変更後は再ログインさせたいので signOut）
      const { error: signOutError } = await supabase.auth.signOut()

      if (signOutError) {
        setMessage('ログアウトでエラーが発生しました。' + signOutError.message)
        return
      }

      router.refresh()
      router.push('/auth/login')
    } catch (error) {
      setMessage('エラーが発生しました。' + String(error))
      return
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container max-w-screen-sm mx-auto py-10">
      <div className="text-center font-bold text-xl mb-10">メールアドレス変更</div>

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* 現在のメールアドレス */}
        <div className="mb-5">
          <div className="text-sm mb-1 font-bold">現在のメールアドレス</div>
          <div className="text-sm">{email}</div>
        </div>

        {/* 新しいメールアドレス */}
        <div className="mb-5">
          <div className="text-sm mb-1 font-bold">新しいメールアドレス</div>
          <input
            type="email"
            className="border rounded-md w-full py-2 px-3 focus:outline-none focus:border-sky-500"
            placeholder="新しいメールアドレス"
            id="email"
            {...register('email', { required: true })}
          />
          <div className="my-3 text-center text-sm text-red-500">
            {errors.email?.message}
          </div>
        </div>

        {/* 変更ボタン */}
        <div className="mb-5">
          {loading ? (
            <Loading />
          ) : (
            <button
              type="submit"
              className="font-bold bg-sky-500 hover:brightness-95 w-full rounded-full p-2 text-white"
            >
              変更
            </button>
          )}
        </div>
      </form>

      {/* メッセージ */}
      {message && <div className="my-5 text-center text-sm text-red-500">{message}</div>}
    </div>
  )
}

export default Email
