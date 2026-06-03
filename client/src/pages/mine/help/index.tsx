/**
 * 帮助与反馈：FAQ + 本地反馈队列（见 docs/mine-help-prd.md）
 */
import { Input, ScrollView, Text, Textarea, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useState } from 'react'
import { SubPageNavHeader } from '../../../components/business/SubPageNavHeader'
import { LEGAL_META } from '../../../constants/legal-documents'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import { appendUserFeedback } from '../../../utils/user-feedback'
import styles from './index.module.scss'

const FAQ_ITEMS = [
  {
    q: '如何添加或切换宝宝？',
    a: '在「我的」顶部宝宝卡片点击切换；最多支持添加多个宝宝档案。',
  },
  {
    q: '周龄为什么和我想的不一样？',
    a: '已出生宝宝的周龄按出生日期与服务器日期计算，出生当天为第 0 周第 0 天，满 7 天进入第 1 周。',
  },
  {
    q: '健康日程依据什么生成？',
    a: '一类疫苗与 0–6 岁儿保按国家规范整理；二类疫苗为自愿接种，可在「管理接种计划」中开关。',
  },
  {
    q: '导出成长数据失败怎么办？',
    a: '请确认已登录且网络正常；若仍失败，可通过下方反馈说明时间段与格式，我们会排查。',
  },
  {
    q: '游客模式有什么限制？',
    a: '游客可浏览部分内容，加入计划、导出数据、AI 深度功能等需微信登录后使用。',
  },
] as const

export default function MineHelpPage() {
  const { fontScale } = useAppContext()
  const [content, setContent] = useState('')
  const [contact, setContact] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleCopyEmail = useCallback(() => {
    void Taro.setClipboardData({
      data: LEGAL_META.contactEmail,
      success: () => {
        void Taro.showToast({ title: '邮箱已复制', icon: 'success' })
      },
    })
  }, [])

  const handleSubmit = useCallback(() => {
    if (submitting) {
      return
    }
    const trimmed = content.trim()
    if (trimmed.length < 5) {
      void Taro.showToast({ title: '请至少输入 5 个字', icon: 'none' })
      return
    }
    setSubmitting(true)
    appendUserFeedback(trimmed, contact)
    setContent('')
    setContact('')
    void Taro.showToast({ title: '感谢反馈，我们已记录', icon: 'success' })
    setSubmitting(false)
  }, [contact, content, submitting])

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <SubPageNavHeader title='帮助与反馈' />
      <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
        {FAQ_ITEMS.map((item) => (
          <View key={item.q} className={styles.faqItem}>
            <Text className={styles.faqQ}>{item.q}</Text>
            <Text className={styles.faqA}>{item.a}</Text>
          </View>
        ))}

        <View className={styles.formCard}>
          <Text className={styles.formTitle}>问题反馈</Text>
          <Textarea
            className={styles.textarea}
            value={content}
            maxlength={500}
            placeholder='请描述你遇到的问题或建议（必填）'
            onInput={(e) => setContent(e.detail.value)}
          />
          <Input
            className={styles.input}
            value={contact}
            maxlength={80}
            placeholder='微信号或邮箱（选填，便于回访）'
            onInput={(e) => setContact(e.detail.value)}
          />
          <View
            className={`${styles.submitBtn} ${submitting ? styles.submitBtnDisabled : ''}`}
            onClick={handleSubmit}
          >
            <Text>{submitting ? '提交中…' : '提交反馈'}</Text>
          </View>
        </View>

        <View className={styles.contactRow}>
          <Text className={styles.contactText}>联系邮箱：{LEGAL_META.contactEmail}</Text>
          <Text className={styles.copyBtn} onClick={handleCopyEmail}>
            复制
          </Text>
        </View>
      </ScrollView>
    </View>
  )
}
