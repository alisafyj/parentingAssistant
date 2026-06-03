/**
 * 我的-导出成长数据：异步任务 + 文件下载。
 */
import { Picker, ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import {
  buildExportDownloadUrl,
  createExportJob,
  getExportJob,
  type ExportFileFormat,
  type ExportJobView,
  type ExportRangeType,
} from '../../../api/export'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import { readAuthSnapshot } from '../../../utils/token-sync'
import styles from './index.module.scss'

const RANGE_OPTIONS: Array<{ label: string; value: ExportRangeType }> = [
  { label: '近 7 天', value: 1 },
  { label: '近 30 天', value: 2 },
  { label: '自定义', value: 3 },
]

const FORMAT_OPTIONS: Array<{ label: string; value: ExportFileFormat }> = [
  { label: 'JSON', value: 1 },
  { label: 'CSV', value: 2 },
]

function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 22}px`
  } catch {
    return '92rpx'
  }
}

function todayYmd(): string {
  const date = new Date()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

export default function ExportPage() {
  const { currentBaby, fontScale } = useAppContext()
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])
  const [rangeIndex, setRangeIndex] = useState(0)
  const [formatIndex, setFormatIndex] = useState(0)
  const [startDate, setStartDate] = useState(todayYmd())
  const [endDate, setEndDate] = useState(todayYmd())
  const [submitting, setSubmitting] = useState(false)
  const [job, setJob] = useState<ExportJobView | null>(null)

  const rangeType = RANGE_OPTIONS[rangeIndex]?.value ?? 1
  const fileFormat = FORMAT_OPTIONS[formatIndex]?.value ?? 1
  const isCustomRange = rangeType === 3

  const handleBack = useCallback(() => {
    void Taro.navigateBack()
  }, [])

  const pollJob = useCallback(async (jobId: string): Promise<ExportJobView> => {
    for (let i = 0; i < 20; i += 1) {
      const current = await getExportJob(jobId)
      if (current.status === 2 || current.status === 3) {
        return current
      }
      await sleep(800)
    }
    return getExportJob(jobId)
  }, [])

  const handleDownload = useCallback(async (readyJob: ExportJobView) => {
    const token = readAuthSnapshot().accessToken
    if (!token) {
      void Taro.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    const download = await Taro.downloadFile({
      url: buildExportDownloadUrl(readyJob.id),
      header: { Authorization: `Bearer ${token}` },
    })
    if (download.statusCode !== 200) {
      void Taro.showToast({ title: '下载失败', icon: 'none' })
      return
    }
    await Taro.openDocument({ filePath: download.tempFilePath, showMenu: true })
  }, [])

  const handleSubmit = useCallback(async () => {
    if (!currentBaby?.id || submitting) {
      return
    }
    setSubmitting(true)
    setJob(null)
    try {
      const created = await createExportJob(currentBaby.id, {
        rangeType,
        fileFormat,
        startDate: isCustomRange ? startDate : undefined,
        endDate: isCustomRange ? endDate : undefined,
      })
      setJob(created)
      const finalJob = await pollJob(created.id)
      setJob(finalJob)
      if (finalJob.status === 2) {
        void Taro.showToast({ title: '导出完成', icon: 'success' })
        try {
          await handleDownload(finalJob)
        } catch {
          void Taro.showToast({
            title: '文件已生成，可点下方重新下载',
            icon: 'none',
          })
        }
      } else if (finalJob.status === 3) {
        void Taro.showToast({ title: finalJob.errorMessage ?? '导出失败', icon: 'none' })
      }
    } catch {
      void Taro.showToast({ title: '导出请求失败，请稍后重试', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }, [
    currentBaby?.id,
    submitting,
    rangeType,
    fileFormat,
    isCustomRange,
    startDate,
    endDate,
    pollJob,
    handleDownload,
  ])

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.header} style={{ paddingTop: headerPaddingTop }}>
        <Text className={styles.back} onClick={handleBack}>
          ‹
        </Text>
        <Text className={styles.title}>导出成长数据</Text>
      </View>

      <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.card}>
          <View className={styles.row}>
            <Text className={styles.rowLabel}>时间范围</Text>
            <Picker
              mode='selector'
              range={RANGE_OPTIONS.map((o) => o.label)}
              value={rangeIndex}
              onChange={(e) => setRangeIndex(Number(e.detail.value))}
            >
              <Text className={styles.pickerValue}>{RANGE_OPTIONS[rangeIndex].label}</Text>
            </Picker>
          </View>

          {isCustomRange ? (
            <>
              <View className={styles.row}>
                <Text className={styles.rowLabel}>开始日期</Text>
                <Picker mode='date' value={startDate} onChange={(e) => setStartDate(e.detail.value)}>
                  <Text className={styles.pickerValue}>{startDate}</Text>
                </Picker>
              </View>
              <View className={styles.row}>
                <Text className={styles.rowLabel}>结束日期</Text>
                <Picker mode='date' value={endDate} onChange={(e) => setEndDate(e.detail.value)}>
                  <Text className={styles.pickerValue}>{endDate}</Text>
                </Picker>
              </View>
            </>
          ) : null}

          <View className={styles.row}>
            <Text className={styles.rowLabel}>文件格式</Text>
            <Picker
              mode='selector'
              range={FORMAT_OPTIONS.map((o) => o.label)}
              value={formatIndex}
              onChange={(e) => setFormatIndex(Number(e.detail.value))}
            >
              <Text className={styles.pickerValue}>{FORMAT_OPTIONS[formatIndex].label}</Text>
            </Picker>
          </View>

          <View
            className={`${styles.submitBtn} ${submitting ? styles.submitBtnDisabled : ''}`}
            onClick={() => void handleSubmit()}
          >
            <Text>{submitting ? '导出中…' : '开始导出'}</Text>
          </View>

          {job ? (
            <View className={styles.statusBox}>
              <Text className={styles.statusText}>
                任务状态：
                {job.status === 0 || job.status === 1
                  ? '处理中'
                  : job.status === 2
                    ? '已完成'
                    : '失败'}
              </Text>
              {job.status === 2 ? (
                <Text className={styles.downloadLink} onClick={() => void handleDownload(job)}>
                  重新下载 {job.fileName}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>

        <Text className={styles.disclaimer}>
          导出内容包含喂养、睡眠、生长、里程碑与早教互动汇总，仅供家庭留存。
        </Text>
      </ScrollView>
    </View>
  )
}
