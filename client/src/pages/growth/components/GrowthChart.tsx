/**
 * 生长曲线：离屏 Canvas 绘制后导出为图片展示，避免小程序原生 Canvas 悬浮与遮挡弹窗。
 */
import { Canvas, Image, Text, View } from '@tarojs/components'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  buildGrowthChartModelSignature,
  type GrowthChartModel,
} from '../utils/chart'
import {
  exportGrowthChartImage,
  getGrowthChartCanvasSizePx,
  GROWTH_CHART_OFFSCREEN_CANVAS_ID,
} from '../utils/growth-chart-draw'
import styles from '../index.module.scss'

export interface GrowthChartProps {
  model: GrowthChartModel
  accentColor: string
  metricKey: string
  emptyHint: string
  /** 弹窗打开时暂停导出，避免与弹层交互时闪动 */
  obscured?: boolean
  onAddRecord: () => void
}

type ChartImageCacheEntry = {
  signature: string
  path: string
}

/** 按指标缓存已导出图片，切换 tab 时立即展示，无需重新占位 */
const chartImageCache = new Map<string, ChartImageCacheEntry>()

function readCachedImage(
  metricKey: string,
  signature: string,
): string {
  const entry = chartImageCache.get(metricKey)
  return entry?.signature === signature ? entry.path : entry?.path ?? ''
}

export function GrowthChart({
  model,
  accentColor,
  metricKey,
  emptyHint,
  obscured = false,
  onAddRecord,
}: GrowthChartProps) {
  const chartSize = useMemo(() => getGrowthChartCanvasSizePx(), [])
  const modelSignature = useMemo(
    () => buildGrowthChartModelSignature(metricKey, model, accentColor),
    [metricKey, model, accentColor],
  )

  const [imageSrc, setImageSrc] = useState(() =>
    readCachedImage(metricKey, modelSignature),
  )
  const [ready, setReady] = useState(() => {
    const entry = chartImageCache.get(metricKey)
    return entry?.signature === modelSignature && !!entry.path
  })

  const lastPaintedSignatureRef = useRef('')
  const exportGenerationRef = useRef(0)
  const modelRef = useRef(model)
  modelRef.current = model

  // 切换体重/身长/头围：优先展示该指标最近一次导出的图
  useEffect(() => {
    const entry = chartImageCache.get(metricKey)
    if (entry?.path) {
      setImageSrc(entry.path)
      setReady(true)
      if (entry.signature === modelSignature) {
        lastPaintedSignatureRef.current = modelSignature
      }
      return
    }
    setImageSrc('')
    setReady(false)
    lastPaintedSignatureRef.current = ''
  }, [metricKey])

  useEffect(() => {
    if (obscured) {
      return undefined
    }

    if (!model.hasUserData && !model.hasReference) {
      setImageSrc('')
      setReady(false)
      lastPaintedSignatureRef.current = ''
      return undefined
    }

    const cached = chartImageCache.get(metricKey)
    if (
      cached?.signature === modelSignature &&
      cached.path &&
      lastPaintedSignatureRef.current === modelSignature
    ) {
      setImageSrc(cached.path)
      setReady(true)
      return undefined
    }

    if (
      lastPaintedSignatureRef.current === modelSignature &&
      chartImageCache.get(metricKey)?.path
    ) {
      return undefined
    }

    const generation = exportGenerationRef.current + 1
    exportGenerationRef.current = generation

    const timer = setTimeout(() => {
      void (async () => {
        try {
          const path = await exportGrowthChartImage(
            GROWTH_CHART_OFFSCREEN_CANVAS_ID,
            modelRef.current,
            accentColor,
          )
          if (exportGenerationRef.current !== generation) {
            return
          }
          chartImageCache.set(metricKey, { signature: modelSignature, path })
          lastPaintedSignatureRef.current = modelSignature
          setImageSrc(path)
          setReady(true)
        } catch {
          if (exportGenerationRef.current !== generation) {
            return
          }
          if (!chartImageCache.get(metricKey)?.path) {
            setImageSrc('')
            setReady(false)
          }
        }
      })()
    }, 48)

    return () => clearTimeout(timer)
  }, [
    obscured,
    metricKey,
    modelSignature,
    accentColor,
    model.hasUserData,
    model.hasReference,
  ])

  const showEmpty = !model.hasUserData
  const showFirstLoadHint =
    !ready && model.hasReference && !imageSrc && !obscured

  return (
    <>
      <Canvas
        type='2d'
        id={GROWTH_CHART_OFFSCREEN_CANVAS_ID}
        canvasId={GROWTH_CHART_OFFSCREEN_CANVAS_ID}
        className={styles.growthChartCanvasOffscreen}
        style={{
          width: `${chartSize.width}px`,
          height: `${chartSize.height}px`,
        }}
      />
      <View
        className={styles.chartCanvasWrap}
        style={obscured ? { visibility: 'hidden' } : undefined}
      >
        {imageSrc ? (
          <Image
            className={styles.chartImage}
            src={imageSrc}
            mode='widthFix'
            style={{ width: '100%', height: `${chartSize.height}px` }}
          />
        ) : (
          <View
            className={styles.chartImagePlaceholder}
            style={{ height: `${chartSize.height}px` }}
          />
        )}
        <View className={styles.chartLegend}>
          <View className={styles.chartLegendItem}>
            <View className={styles.chartLegendBand} />
            <Text>WHO 正常范围</Text>
          </View>
          <View className={styles.chartLegendItem}>
            <View className={styles.chartLegendMedian} />
            <Text>P50 中位</Text>
          </View>
          <View className={styles.chartLegendItem}>
            <View
              className={styles.chartLegendUser}
              style={{ background: accentColor }}
            />
            <Text>宝宝数据</Text>
          </View>
        </View>
        {showEmpty ? (
          <View className={styles.chartEmptyOverlay}>
            <Text>{emptyHint}</Text>
            <Text className={styles.chartEmptyAction} onClick={onAddRecord}>
              立即添加 ›
            </Text>
          </View>
        ) : null}
        {showFirstLoadHint ? (
          <View className={styles.chartLoadingHint}>
            <Text>绘制曲线中...</Text>
          </View>
        ) : null}
      </View>
    </>
  )
}
