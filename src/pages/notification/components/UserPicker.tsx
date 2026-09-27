import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import * as userApi from '@/api/modules/user'
import { Input } from '@/components/ui/input'

interface UserPickerProps {
  onSelect: (userId: number, displayName: string) => void
  placeholder?: string
}

/**
 * 用户搜索选择器：通过 userApi.searchUsers 按用户名/姓名搜索，
 * 在下拉列表中选择目标用户。可复用于其他需要用户选择的模块。
 */
export function UserPicker({ onSelect, placeholder }: UserPickerProps) {
  const { t } = useTranslation()
  const resolvedPlaceholder = placeholder ?? t('views.notification.userSearchPlaceholder')
  const [keyword, setKeyword] = useState('')
  const [focused, setFocused] = useState(false)

  const { data: users = [] } = useQuery({
    queryKey: ['user-search', keyword],
    queryFn: () => userApi.searchUsers(keyword),
    enabled: keyword.trim().length >= 1,
  })

  return (
    <div className="relative">
      <Input
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 200)}
        placeholder={resolvedPlaceholder}
        className="bg-zinc-900 border-zinc-800 text-zinc-100 text-sm"
      />
      {focused && users.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full bg-zinc-800 border border-zinc-700 rounded-md max-h-48 overflow-auto shadow-lg">
          {users.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-700 text-sm text-zinc-100"
                onClick={() => {
                  const displayName = u.realName || u.username
                  onSelect(u.id, displayName)
                  setKeyword(displayName)
                  setFocused(false)
                }}
              >
                {u.realName || u.username}
                {u.username && <span className="text-zinc-400 ml-1">({u.username})</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
