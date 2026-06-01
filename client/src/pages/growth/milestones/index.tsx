/**
 * 里程碑技能树页面。
 */
import { Input, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import {
  achieveGrowthMilestone,
  getMilestoneTree,
  type MilestoneAbilityView,
  type MilestoneNodeView,
  type MilestoneTreeView,
} from '../../../api/growth'
import { useAppContext } from '../../../context/AppContext'
import { GUEST_MILESTONE_TREE } from './sample-milestone-tree'
import styles from './index.module.scss'

interface InputEvent {
  detail: {
    value: string
  }
}

interface BranchLayout {
  left: number
  top: number
  side: 'left' | 'right'
  railLeft: number
  railTop: number
  railWidth: number
  railRotate: number
  labelLeft: number
  labelTop: number
  nodeOffsets: Array<{ left: number; top: number }>
}

const BRANCH_LAYOUTS: BranchLayout[] = [
  {
    left: 26,
    top: 74,
    side: 'left',
    railLeft: 132,
    railTop: 128,
    railWidth: 212,
    railRotate: -24,
    labelLeft: 0,
    labelTop: 10,
    nodeOffsets: [
      { left: 88, top: 62 },
      { left: 24, top: 142 },
      { left: 126, top: 218 },
      { left: 52, top: 300 },
      { left: 152, top: 382 },
      { left: 78, top: 456 },
      { left: 16, top: 528 },
    ],
  },
  {
    left: 342,
    top: 82,
    side: 'right',
    railLeft: -18,
    railTop: 132,
    railWidth: 218,
    railRotate: 24,
    labelLeft: 118,
    labelTop: 8,
    nodeOffsets: [
      { left: 118, top: 62 },
      { left: 186, top: 144 },
      { left: 82, top: 224 },
      { left: 158, top: 306 },
      { left: 58, top: 386 },
      { left: 134, top: 464 },
      { left: 200, top: 532 },
    ],
  },
  {
    left: 42,
    top: 306,
    side: 'left',
    railLeft: 118,
    railTop: 92,
    railWidth: 190,
    railRotate: -12,
    labelLeft: 8,
    labelTop: 0,
    nodeOffsets: [
      { left: 78, top: 54 },
      { left: 12, top: 132 },
      { left: 116, top: 196 },
      { left: 44, top: 274 },
      { left: 144, top: 340 },
      { left: 78, top: 410 },
      { left: 4, top: 468 },
    ],
  },
  {
    left: 348,
    top: 318,
    side: 'right',
    railLeft: -4,
    railTop: 90,
    railWidth: 190,
    railRotate: 12,
    labelLeft: 124,
    labelTop: 0,
    nodeOffsets: [
      { left: 120, top: 52 },
      { left: 190, top: 132 },
      { left: 86, top: 198 },
      { left: 156, top: 276 },
      { left: 56, top: 342 },
      { left: 126, top: 412 },
      { left: 200, top: 470 },
    ],
  },
  {
    left: 204,
    top: 18,
    side: 'right',
    railLeft: 78,
    railTop: 118,
    railWidth: 164,
    railRotate: 90,
    labelLeft: 64,
    labelTop: 0,
    nodeOffsets: [
      { left: 104, top: 68 },
      { left: 28, top: 146 },
      { left: 164, top: 154 },
      { left: 82, top: 236 },
      { left: 8, top: 306 },
      { left: 178, top: 316 },
      { left: 104, top: 394 },
    ],
  },
]

function todayYmd(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function statusText(node: MilestoneNodeView): string {
  if (node.status === 'achieved') {
    return '已点亮'
  }
  if (node.status === 'recommended') {
    return '本阶段'
  }
  if (node.status === 'locked') {
    return node.ageMonthLabel
  }
  return '可记录'
}

function getNodeClassName(node: MilestoneNodeView): string {
  return `${styles.skillFruit} ${node.status === 'achieved' ? styles.skillFruitAchieved : ''} ${
    node.status === 'recommended' ? styles.skillFruitRecommended : ''
  } ${node.status === 'locked' ? styles.skillFruitLocked : ''}`
}

function TreeBranch({
  ability,
  index,
  onNodeClick,
}: {
  ability: MilestoneAbilityView
  index: number
  onNodeClick: (node: MilestoneNodeView) => void
}) {
  const layout = BRANCH_LAYOUTS[index % BRANCH_LAYOUTS.length]
  const sortedNodes = [...ability.nodes].sort((prev, next) => {
    if (prev.suggestedStartWeek !== next.suggestedStartWeek) {
      return prev.suggestedStartWeek - next.suggestedStartWeek
    }
    return prev.sortOrder - next.sortOrder
  })

  return (
    <View
      className={styles.treeBranch}
      style={{
        left: `${layout.left}rpx`,
        top: `${layout.top}rpx`,
      }}
    >
      <View
        className={styles.branchRail}
        style={{
          left: `${layout.railLeft}rpx`,
          top: `${layout.railTop}rpx`,
          width: `${layout.railWidth}rpx`,
          background: ability.themeColor,
          transform: `rotate(${layout.railRotate}deg)`,
        }}
      />
      <View
        className={`${styles.branchLabel} ${
          layout.side === 'left' ? styles.branchLabelLeft : styles.branchLabelRight
        }`}
        style={{
          left: `${layout.labelLeft}rpx`,
          top: `${layout.labelTop}rpx`,
          color: ability.themeColor,
        }}
      >
        <Text className={styles.branchLeaf}>✦</Text>
        <Text>{ability.label}</Text>
        <Text className={styles.branchCount}>
          {ability.achievedCount}/{ability.totalCount}
        </Text>
      </View>
      {sortedNodes.map((node, nodeIndex) => {
        const offset = layout.nodeOffsets[nodeIndex % layout.nodeOffsets.length]
        return (
          <View
            key={node.id}
            className={getNodeClassName(node)}
            style={{
              left: `${offset.left}rpx`,
              top: `${offset.top}rpx`,
              borderColor: ability.themeColor,
            }}
            onClick={() => onNodeClick(node)}
          >
            <View className={styles.skillFruitGlow} style={{ background: ability.themeColor }} />
            <View className={styles.skillFruitCore} style={{ background: ability.themeColor }}>
              <Text>{node.status === 'achieved' ? '✓' : node.icon}</Text>
            </View>
            <Text className={styles.skillFruitTitle}>{node.title}</Text>
            <Text className={styles.skillFruitMeta}>{statusText(node)}</Text>
          </View>
        )
      })}
    </View>
  )
}

export default function MilestoneTreePage() {
  const { currentBaby, isGuest } = useAppContext()
  const [tree, setTree] = useState<MilestoneTreeView | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedNode, setSelectedNode] = useState<MilestoneNodeView | null>(null)
  const [overviewOpen, setOverviewOpen] = useState(false)
  const [achievedDate, setAchievedDate] = useState(todayYmd())
  const [note, setNote] = useState('')

  const loadTree = useCallback(async () => {
    if (isGuest) {
      setTree(GUEST_MILESTONE_TREE)
      return
    }
    if (!currentBaby?.id) {
      void Taro.showToast({ title: '请先选择宝宝', icon: 'none' })
      return
    }
    setLoading(true)
    try {
      const data = await getMilestoneTree(currentBaby.id)
      setTree(data)
    } finally {
      setLoading(false)
    }
  }, [currentBaby?.id, isGuest])

  useDidShow(() => {
    void loadTree()
  })

  const progressPercent = useMemo(() => {
    if (!tree?.summary.totalCount) {
      return 0
    }
    return Math.round((tree.summary.achievedCount / tree.summary.totalCount) * 100)
  }, [tree])

  const handleNodeClick = useCallback(
    (node: MilestoneNodeView) => {
      if (node.locked) {
        void Taro.showToast({
          title: '这个技能还早一点，接近月龄后再观察',
          icon: 'none',
        })
        return
      }
      setSelectedNode(node)
      setAchievedDate(node.achievedDate ?? todayYmd())
      setNote(node.note ?? '')
    },
    [],
  )

  const handleRequireLogin = useCallback(() => {
    void Taro.showModal({
      title: '登录后保存里程碑',
      content: '登录后可保存宝宝里程碑，并与首页成长卡片同步点亮。',
      confirmText: '去登录',
      success: (res) => {
        if (res.confirm) {
          void Taro.reLaunch({ url: '/pages/welcome/index' })
        }
      },
    })
  }, [])

  const handleSubmit = useCallback(async () => {
    if (!selectedNode || selectedNode.status === 'achieved') {
      setSelectedNode(null)
      return
    }
    if (isGuest) {
      handleRequireLogin()
      return
    }
    if (!currentBaby?.id) {
      return
    }
    await achieveGrowthMilestone(currentBaby.id, selectedNode.id, {
      achievedDate,
      note,
    })
    void Taro.showToast({ title: '已点亮技能', icon: 'success' })
    setSelectedNode(null)
    await loadTree()
  }, [
    achievedDate,
    currentBaby?.id,
    handleRequireLogin,
    isGuest,
    loadTree,
    note,
    selectedNode,
  ])

  return (
    <View className={styles.page}>
      <View className={styles.navBar}>
        <View className={styles.backButton} onClick={() => Taro.navigateBack()}>
          <Text>‹</Text>
        </View>
        <Text className={styles.navTitle}>🌿 里程碑技能树 🌿</Text>
        <View className={styles.overviewButton} onClick={() => setOverviewOpen(true)}>
          <Text>技能总览</Text>
        </View>
      </View>

      <View className={styles.heroPill}>
        <Text className={styles.babyFace}>👶</Text>
        <Text>
          {tree?.baby.name ?? '宝宝'}已解锁{' '}
          <Text className={styles.heroNumber}>{tree?.summary.achievedCount ?? 0}</Text>{' '}
          个技能
        </Text>
      </View>

      {tree?.mode === 'prenatal' ? (
        <View className={styles.prenatalCard}>
          <Text className={styles.prenatalIcon}>🌱</Text>
          <Text className={styles.prenatalTitle}>出生后开始记录新本领</Text>
          <Text className={styles.prenatalText}>
            宝宝出生后，这里会逐步点亮抬头、微笑、抓握等成长里程碑。
          </Text>
        </View>
      ) : (
        <ScrollView scrollY className={styles.treeScroll} enhanced showScrollbar={false}>
          <View className={styles.scrollContent}>
          <View className={styles.summaryCard}>
            <View>
              <Text className={styles.summaryTitle}>{tree?.baby.ageLabel ?? '成长中'}</Text>
              <Text className={styles.summarySub}>
                本阶段推荐观察 {tree?.summary.currentWeekRecommendedCount ?? 0} 个技能
              </Text>
            </View>
            <View className={styles.progressRing}>
              <Text>{progressPercent}%</Text>
            </View>
          </View>

          <View className={styles.treeLegend}>
            <View className={styles.legendItem}>
              <Text className={`${styles.legendDot} ${styles.legendDotAchieved}`}>✓</Text>
              <Text>已点亮</Text>
            </View>
            <View className={styles.legendItem}>
              <Text className={`${styles.legendDot} ${styles.legendDotRecommended}`}>•</Text>
              <Text>本阶段</Text>
            </View>
            <View className={styles.legendItem}>
              <Text className={`${styles.legendDot} ${styles.legendDotLocked}`}>锁</Text>
              <Text>未来技能</Text>
            </View>
          </View>

          <View className={styles.treeCanvas}>
            <View className={styles.canopyGlow} />
            <View className={styles.trunk} />
            <View className={styles.trunkGlow} />
            <View className={styles.treeBase}>
              <Text>{tree?.baby.ageLabel ?? '成长中'}</Text>
            </View>
            {tree?.abilities.map((ability, index) => (
              <TreeBranch
                key={ability.type}
                ability={ability}
                index={index}
                onNodeClick={handleNodeClick}
              />
            ))}
          </View>

          <View className={styles.bottomHint}>
            <Text>点亮更多技能，见证成长每一步</Text>
          </View>
          <Text className={styles.disclaimer}>
            本工具仅提供健康科普信息，不构成医疗建议或诊断。
          </Text>
          </View>
        </ScrollView>
      )}

      {selectedNode ? (
        <View className={styles.sheetMask} onClick={() => setSelectedNode(null)}>
          <View className={styles.recordSheet} onClick={(event) => event.stopPropagation()}>
            <Text className={styles.sheetClose} onClick={() => setSelectedNode(null)}>
              ×
            </Text>
            <Text className={styles.sheetTitle}>
              {selectedNode.status === 'achieved' ? '已经点亮啦' : '做到了吗？'}
            </Text>
            <Text className={styles.sheetSkill}>{selectedNode.title}</Text>
            <Text className={styles.sheetDesc}>{selectedNode.description}</Text>
            <View className={styles.formRow}>
              <Text>达成日期</Text>
              <Input
                className={styles.formInput}
                value={achievedDate}
                disabled={selectedNode.status === 'achieved'}
                onInput={(event: InputEvent) => setAchievedDate(event.detail.value)}
              />
            </View>
            <View className={styles.formRowLarge}>
              <Text>备注</Text>
              <Input
                className={styles.formInput}
                value={note}
                placeholder='记录宝宝当时的小表现'
                disabled={selectedNode.status === 'achieved'}
                onInput={(event: InputEvent) => setNote(event.detail.value)}
              />
            </View>
            <View className={styles.sheetButton} onClick={() => void handleSubmit()}>
              <Text>{selectedNode.status === 'achieved' ? '知道啦' : '记录'}</Text>
            </View>
          </View>
        </View>
      ) : null}

      {overviewOpen ? (
        <View className={styles.sheetMask} onClick={() => setOverviewOpen(false)}>
          <View className={styles.overviewSheet} onClick={(event) => event.stopPropagation()}>
            <Text className={styles.sheetClose} onClick={() => setOverviewOpen(false)}>
              ×
            </Text>
            <Text className={styles.sheetTitle}>技能总览</Text>
            <Text className={styles.sheetDesc}>按五大能力查看已点亮和待观察的小本领。</Text>
            <ScrollView scrollY className={styles.overviewList} enhanced showScrollbar={false}>
              {tree?.abilities.map((ability) => (
                <View key={ability.type} className={styles.overviewAbility}>
                  <View className={styles.overviewAbilityHead}>
                    <Text style={{ color: ability.themeColor }}>{ability.label}</Text>
                    <Text>
                      {ability.achievedCount}/{ability.totalCount}
                    </Text>
                  </View>
                  <View className={styles.overviewNodes}>
                    {ability.nodes.map((node) => (
                      <Text
                        key={node.id}
                        className={`${styles.overviewNodeChip} ${
                          node.status === 'achieved' ? styles.overviewNodeDone : ''
                        }`}
                      >
                        {node.status === 'achieved' ? '✓ ' : ''}
                        {node.title}
                      </Text>
                    ))}
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      ) : null}

      {loading ? (
        <View className={styles.loadingLayer}>
          <Text>正在加载技能树...</Text>
        </View>
      ) : null}
    </View>
  )
}
