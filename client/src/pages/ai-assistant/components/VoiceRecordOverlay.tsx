/**
 * 语音录制全屏浮层：按住说话时的视觉反馈与上滑取消提示。
 */
import { Text, View } from '@tarojs/components'
import type { VoiceInputPhase } from '../hooks/use-voice-input'
import styles from '../index.module.scss'

export interface VoiceRecordOverlayProps {
  visible: boolean
  phase: VoiceInputPhase
  partialText: string
  cancelHint: boolean
  onTouchMove: (event: import('@tarojs/components').ITouchEvent) => void
  onTouchEnd: () => void
  onTouchCancel: () => void
}

export function VoiceRecordOverlay({
  visible,
  phase,
  partialText,
  cancelHint,
  onTouchMove,
  onTouchEnd,
  onTouchCancel,
}: VoiceRecordOverlayProps) {
  if (!visible) {
    return null
  }

  const hintText =
    phase === 'recognizing'
      ? partialText || '正在识别...'
      : cancelHint
        ? '松开手指，取消发送'
        : '松开发送，上滑取消'

  return (
    <View
      className={styles.voiceOverlay}
      catchMove
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchCancel}
    >
      <View
        className={[
          styles.voiceOverlayCard,
          cancelHint ? styles.voiceOverlayCardCancel : '',
        ].join(' ')}
      >
        <View className={styles.voiceWave}>
          <View className={styles.voiceWaveBar} />
          <View className={styles.voiceWaveBar} />
          <View className={styles.voiceWaveBar} />
        </View>
        <Text className={styles.voiceOverlayHint}>{hintText}</Text>
        {partialText ? (
          <Text className={styles.voiceOverlayPreview}>{partialText}</Text>
        ) : null}
      </View>
    </View>
  )
}
