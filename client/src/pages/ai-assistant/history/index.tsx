/**
 * AI 历史记录页。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import {
  deleteAiSession,
  listAiSessions,
  type AiSessionListItem,
} from '../../../api/ai'
import { groupAiSessionsByDate } from '../utils/history-group'
import styles from './index.module.scss'

function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 18}px`
  } catch {
    return '92rpx'
  }
}

function formatTime(value: string): string {
  const date = new Date(value)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hour = `${date.getHours()}`.padStart(2, '0')
  const minute = `${date.getMinutes()}`.padStart(2, '0')
  const today = new Date()
  if (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  ) {
    return `${hour}:${minute}`
  }
  return `${month}-${day} ${hour}:${minute}`
}

export default function AiHistoryPage() {
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])
  const [items, setItems] = useState<AiSessionListItem[]>([])
  const [loading, setLoading] = useState(false)
  const [revealedId, setRevealedId] = useState('')
  const [touchStartX, setTouchStartX] = useState(0)

  const groups = useMemo(() => groupAiSessionsByDate(items), [items])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listAiSessions({ page: 1, limit: 50 })
      setItems(data.items)
    } finally {
      setLoading(false)
    }
  }, [])

  useDidShow(() => {
    void load()
  })

  const handleBack = useCallback(() => {
    void Taro.navigateBack()
  }, [])

  const handleSearch = useCallback(() => {
    void Taro.showToast({ title: '搜索即将上线', icon: 'none' })
  }, [])

  const handleOpen = useCallback((sessionId: string) => {
    void Taro.navigateTo({
      url: `/pages/ai-assistant/index?sessionId=${sessionId}`,
    })
  }, [])

  const handleDelete = useCallback(
    async (sessionId: string) => {
      const confirm = await Taro.showModal({
        title: '删除记录',
        content: '删除后该会话将不再展示，是否继续？',
        confirmText: '删除',
        confirmColor: '#f0444f',
        cancelText: '取消',
      })
      if (!confirm.confirm) {
        return
      }
      await deleteAiSession(sessionId)
      setItems((prev) => prev.filter((item) => item.id !== sessionId))
      setRevealedId('')
      void Taro.showToast({ title: '已删除', icon: 'none' })
    },
    [],
  )

  const handleTouchEnd = useCallback(
    (sessionId: string, clientX: number) => {
      const delta = clientX - touchStartX
      setRevealedId(delta < -40 ? sessionId : '')
    },
    [touchStartX],
  )

  return (
    <View className={styles.page}>
      <View className={styles.header} style={{ paddingTop: headerPaddingTop }}>
        <Text className={styles.backIcon} onClick={handleBack}>‹</Text>
        <Text className={styles.title}>历史记录</Text>
        <Text className={styles.searchIcon} onClick={handleSearch}>⌕</Text>
      </View>

      <ScrollView className={styles.content} scrollY enhanced showScrollbar={false}>
        {loading ? (
          <View className={styles.emptyBox}>
            <Text>正在加载历史记录...</Text>
          </View>
        ) : null}

        {!loading && groups.length === 0 ? (
          <View className={styles.emptyBox}>
            <Text className={styles.emptyTitle}>还没有 AI 问答记录</Text>
            <Text className={styles.emptyText}>回到 AI 助手，开始第一次提问吧。</Text>
          </View>
        ) : null}

        {groups.map((group) => (
          <View key={group.key} className={styles.group}>
            <View className={styles.groupTitle}>
              <View className={styles.groupBar} />
              <Text>{group.label}</Text>
            </View>
            {group.items.map((item) => (
              <View
                key={item.id}
                className={styles.swipeWrap}
                onTouchStart={(event) => {
                  setTouchStartX(event.changedTouches[0]?.clientX ?? 0)
                }}
                onTouchEnd={(event) => {
                  handleTouchEnd(item.id, event.changedTouches[0]?.clientX ?? 0)
                }}
              >
                <View
                  className={`${styles.sessionCard} ${
                    revealedId === item.id ? styles.sessionCardRevealed : ''
                  }`}
                  onClick={() => handleOpen(item.id)}
                >
                  <View className={styles.robotAvatar}>
                    <Text>🤖</Text>
                  </View>
                  <View className={styles.sessionCopy}>
                    <Text className={styles.sessionTitle}>{item.title}</Text>
                    <Text className={styles.sessionSummary}>{item.summary}</Text>
                  </View>
                  <Text className={styles.sessionTime}>{formatTime(item.updatedAt)}</Text>
                  <Text className={styles.sessionArrow}>›</Text>
                </View>
                <View className={styles.deleteButton} onClick={() => void handleDelete(item.id)}>
                  <Text>删除</Text>
                </View>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  )
}
