/**
 * 微信小程序录音能力封装（个人小程序可用，无需第三方插件）。
 */
import Taro from '@tarojs/taro'

export interface VoiceRecordStopResult {
  tempFilePath: string
  duration: number
  fileSize: number
}

type RecorderManager = Taro.RecorderManager

/** 当前环境是否支持录音 */
export function isVoiceRecordSupported(): boolean {
  return process.env.TARO_ENV === 'weapp'
}

/** 申请麦克风权限，拒绝时引导用户去设置页 */
export async function ensureMicrophonePermission(): Promise<boolean> {
  try {
    const { authSetting } = await Taro.getSetting()
    if (authSetting['scope.record'] === true) {
      return true
    }
    if (authSetting['scope.record'] === false) {
      return openRecordSettingModal()
    }
    await Taro.authorize({ scope: 'scope.record' })
    return true
  } catch {
    return openRecordSettingModal()
  }
}

function openRecordSettingModal(): Promise<boolean> {
  return new Promise((resolve) => {
    void Taro.showModal({
      title: '需要麦克风权限',
      content: '开启麦克风后即可使用语音提问',
      confirmText: '去设置',
      cancelText: '取消',
      success: (res) => {
        if (!res.confirm) {
          resolve(false)
          return
        }
        void Taro.openSetting({
          success: (setting) => {
            resolve(setting.authSetting['scope.record'] === true)
          },
          fail: () => resolve(false),
        })
      },
      fail: () => resolve(false),
    })
  })
}

/** 创建并绑定录音管理器 */
export function createVoiceRecorder(handlers: {
  onStart: () => void
  onStop: (result: VoiceRecordStopResult) => void
  onError: (message: string) => void
}): RecorderManager | null {
  if (!isVoiceRecordSupported()) {
    return null
  }

  const recorder = Taro.getRecorderManager()
  recorder.onStart(() => {
    handlers.onStart()
  })
  recorder.onStop((res) => {
    handlers.onStop({
      tempFilePath: res.tempFilePath,
      duration: res.duration ?? 0,
      fileSize: res.fileSize ?? 0,
    })
  })
  recorder.onError((res) => {
    handlers.onError(res.errMsg || '录音失败')
  })
  return recorder
}

export const VOICE_RECORD_OPTIONS: Taro.RecorderManager.StartOption = {
  duration: 60000,
  sampleRate: 16000,
  numberOfChannels: 1,
  encodeBitRate: 96000,
  format: 'mp3',
}
