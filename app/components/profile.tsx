'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'
import { v4 as uuidv4 } from 'uuid'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Image from 'next/image'
import * as z from 'zod'

import Loading from '@/app/loading'
import type { Database } from '@/lib/database.types'
import useStore from '@/app/store'

// 入力データの検証ルール
const schema = z.object({
  name: z.string().min(2, { message: '2文字以上入力する必要があります。' }),
  introduce: z.string().min(0),
})

type Schema = z.infer<typeof schema>

const Profile = () => {
  const router = useRouter()

  // Supabase client（ブラウザ用）
  const supabase = useMemo(
    () =>
      createBrowserClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      ),
    []
  )

  const { user } = useStore()

  const [loading, setLoading] = useState(false)
  const [avatar, setAvatar] = useState<File | null>(null)
  const [message, setMessage] = useState('')
  const [fileMessage, setFileMessage] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('/default.png')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Schema>({
    defaultValues: {
      name: user?.name ?? '',
      introduce: user?.introduce ?? '',
    },
    resolver: zodResolver(schema),
  })

  // user が後から入ってくる可能性があるので reset でフォームに反映
  useEffect(() => {
    reset({
      name: user?.name ?? '',
      introduce: user?.introduce ?? '',
    })

    if (user?.avatar_url) setAvatarUrl(user.avatar_url)
  }, [user, reset])

  // 画像選択
  const onUploadImage = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    setFileMessage('')

    if (!files || files.length === 0) {
      setFileMessage('画像をアップロードしてください。')
      return
    }

    const file = files[0]
    const fileSizeMb = file.size / 1024 / 1024
    const fileType = file.type

    if (fileSizeMb > 2) {
      setFileMessage('画像サイズを2MB以下にする必要があります。')
      return
    }

    if (fileType !== 'image/jpeg' && fileType !== 'image/png') {
      setFileMessage('画像はjpgまたはpng形式である必要があります。')
      return
    }

    setAvatar(file)
  }, [])

  // 送信
  const onSubmit: SubmitHandler<Schema> = async (data) => {
    setLoading(true)
    setMessage('')

    try {
      if (!user?.id) {
        setMessage('ユーザー情報が取得できません。再ログインしてください。')
        return
      }

      let avatar_url = user.avatar_url ?? ''

      // 画像が選ばれていればアップロード
      if (avatar) {
        const { data: storageData, error: storageError } = await supabase.storage
          .from('profile')
          .upload(`${user.id}/${uuidv4()}`, avatar)

        if (storageError) {
          setMessage('画像アップロードでエラーが発生しました。' + storageError.message)
          return
        }

        const { data: urlData } = supabase.storage
          .from('profile')
          .getPublicUrl(storageData.path)

        avatar_url = urlData.publicUrl

        // 古い画像があれば削除（必要なら default.png を除外してください）
        if (user.avatar_url) {
          const oldFileName = user.avatar_url.split('/').slice(-1)[0]
          await supabase.storage.from('profile').remove([`${user.id}/${oldFileName}`])
        }
      }

      // プロフィール更新
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          name: data.name,
          introduce: data.introduce,
          avatar_url,
        })
        .eq('id', user.id)

      if (updateError) {
        setMessage('プロフィール更新でエラーが発生しました。' + updateError.message)
        return
      }

      // 画面へ反映
      if (avatar_url) setAvatarUrl(avatar_url)
      setAvatar(null)
      setMessage('プロフィールを更新しました。')
      router.refresh()
    } catch (error) {
      setMessage('エラーが発生しました。' + String(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container max-w-screen-sm mx-auto py-10">
      {/* タイトル */}
      <div className="text-center font-bold text-xl mb-8">プロフィール</div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* アバター */}
        <div className="flex flex-col items-center justify-center">
          <div className="mb-4">
            {/* fill をやめて確実に小さく */}
            <Image
              src={avatarUrl}
              alt="avatar"
              width={96}
              height={96}
              className="rounded-full object-cover"
              priority
            />
          </div>

          <div className="flex flex-col items-center text-sm">
            <input
              type="file"
              id="avatar"
              onChange={onUploadImage}
              className="text-sm
                file:mr-4 file:rounded-full file:border-0
                file:bg-blue-50 file:px-4 file:py-2
                file:text-sm file:font-bold file:text-blue-600
                hover:file:bg-blue-100"
            />

            {fileMessage && (
              <div className="text-center text-red-500 mt-3">{fileMessage}</div>
            )}
          </div>
        </div>

        {/* 名前 */}
        <div>
          <div className="text-sm mb-2 font-bold">名前</div>
          <input
            type="text"
            className="border rounded-md w-full py-2 px-3 focus:outline-none focus:border-blue-500"
            placeholder="名前"
            id="name"
            {...register('name')}
          />
          <div className="mt-2 text-center text-sm text-red-500">
            {errors.name?.message}
          </div>
        </div>

        {/* 自己紹介 */}
        <div>
          <div className="text-sm mb-2 font-bold">自己紹介</div>
          <textarea
            className="border rounded-md w-full py-2 px-3 focus:outline-none focus:border-blue-500"
            placeholder="自己紹介"
            id="introduce"
            rows={6}
            {...register('introduce')}
          />
        </div>

        {/* 変更ボタン */}
        <div>
          {loading ? (
            <Loading />
          ) : (
            <button
              type="submit"
              className="font-bold bg-blue-500 hover:bg-blue-600 w-full rounded-full py-2 text-white transition"
            >
              変更
            </button>
          )}
        </div>
      </form>

      {/* メッセージ */}
      {message && <div className="mt-6 text-center text-red-500">{message}</div>}
    </div>
  )
}

export default Profile
