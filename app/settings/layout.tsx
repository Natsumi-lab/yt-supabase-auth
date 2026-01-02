'use client'

import {
  UserCircleIcon,
  EnvelopeIcon,
  KeyIcon,
  ArrowLeftOnRectangleIcon,
} from '@heroicons/react/24/outline'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import type { ComponentType, SVGProps } from 'react'

// icon の型を明示（← 取り消し線対策）
type NavItem = {
  name: string
  href: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
}

// ナビゲーション
const subNavigation: NavItem[] = [
  {
    name: 'プロフィール',
    icon: UserCircleIcon,
    href: '/settings/profile',
  },
  {
    name: 'メールアドレス',
    icon: EnvelopeIcon,
    href: '/settings/email',
  },
  {
    name: 'パスワード',
    icon: KeyIcon,
    href: '/settings/password',
  },
  {
    name: 'ログアウト',
    icon: ArrowLeftOnRectangleIcon,
    href: '/settings/logout',
  },
]

// レイアウト
const SettingsLayout = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname()

  return (
    <div className="grid grid-cols-3 gap-6">
      {/* サイドメニュー */}
      <div className="col-span-1 flex flex-col space-y-1 text-sm font-bold">
        {subNavigation.map((item) => {
          const active = item.href === pathname

          return (
            <Link href={item.href} key={item.href}>
              <div
                className={`flex items-center px-4 py-2 rounded-full transition
                  ${active ? 'bg-sky-100 text-sky-500' : 'text-gray-700'}
                  hover:bg-sky-100`}
              >
                {/* アイコンサイズを固定（← デカくなる問題を完全に防ぐ） */}
                <item.icon className="w-4 h-4 mr-2 shrink-0" />
                <span>{item.name}</span>
              </div>
            </Link>
          )
        })}
      </div>

      {/* メイン */}
      <div className="col-span-2">{children}</div>
    </div>
  )
}

export default SettingsLayout
