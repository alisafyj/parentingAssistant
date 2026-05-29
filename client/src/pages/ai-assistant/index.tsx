/**
 * AI 助手页：循证育儿问答主入口。
 */
import { ScrollView, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo } from 'react'
import { useAppContext } from '../../context/AppContext'
import {
  CUSTOM_TAB_BAR_INDEX,
  useCustomTabBarSelected,
} from '../../utils/custom-tab-bar'
import { FONT_SCALE_CLASS_MAP } from '../../utils/font-scale'
import { AiHeader } from './components/AiHeader'
import { ChatInputBar } from './components/ChatInputBar'
import { DisclaimerBar } from './components/DisclaimerBar'
import { EmergencyCard } from './components/EmergencyCard'
import { MessageList } from './components/MessageList'
import { PresetQuestionPanel } from './components/PresetQuestionPanel'
import { VoiceRecordOverlay } from './components/VoiceRecordOverlay'
import { WelcomeBubble } from './components/WelcomeBubble'
import { useAiAssistantPage } from './hooks/use-ai-assistant-page'
import styles from './index.module.scss'

function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 38}px`
  } catch {
    return '92rpx'
  }
}

export default function AiAssistantPage() {
  const page = useAiAssistantPage()
  const { fontScale } = useAppContext()
  useCustomTabBarSelected(CUSTOM_TAB_BAR_INDEX.ai)
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.headerWrap} style={{ paddingTop: headerPaddingTop }}>
        <AiHeader
          onNewSession={page.startNewSession}
          onOpenToolbox={page.openToolbox}
          onOpenHistory={page.openHistory}
        />
        <DisclaimerBar />
      </View>

      <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.tabContent}>
          {page.messages.length === 0 ? <WelcomeBubble babyLabel={page.babyLabel} /> : null}
          <MessageList
            messages={page.messages}
            generating={page.generating}
            streamingText={page.streamingText}
            onFollowUpClick={page.sendQuestion}
          />
          <PresetQuestionPanel
            categories={page.presetCategories}
            activeCategory={page.activeCategory}
            expanded={page.presetExpanded}
            collapsed={page.presetCollapsed}
            onCategoryChange={page.setActiveCategory}
            onQuestionClick={page.sendQuestion}
            onToggleExpanded={page.togglePresetExpanded}
            onExpandCollapsed={page.expandCollapsedPreset}
          />
        </View>
      </ScrollView>

      <ChatInputBar
        value={page.inputValue}
        disabled={page.generating}
        isGuest={page.isGuest}
        placeholder={page.inputPlaceholder}
        voicePhase={page.voicePhase}
        onChange={page.setInputValue}
        onSubmit={() => void page.sendQuestion()}
        onRequireLogin={page.requireLogin}
        onVoiceTouchStart={page.handleVoiceTouchStart}
        onVoiceTouchMove={page.handleVoiceTouchMove}
        onVoiceTouchEnd={page.handleVoiceTouchEnd}
        onVoiceTouchCancel={page.handleVoiceTouchCancel}
      />

      <VoiceRecordOverlay
        visible={page.isVoiceActive}
        phase={page.voicePhase}
        partialText={page.voicePartialText}
        cancelHint={page.voiceCancelHint}
        onTouchMove={page.handleVoiceTouchMove}
        onTouchEnd={page.handleVoiceTouchEnd}
        onTouchCancel={page.handleVoiceTouchCancel}
      />

      {page.emergency ? (
        <EmergencyCard
          response={page.emergency}
          onCall={page.callEmergency}
          onClose={page.closeEmergency}
        />
      ) : null}
    </View>
  )
}
