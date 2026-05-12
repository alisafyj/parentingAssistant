/**
 * 睡眠质量
 *
 * 来源：mermaid `睡眠记录写入与今日聚合更新.mermaid` 输入项「质量」。
 * 仅做主观分级，用于成长 TAB 简单趋势统计，不参与诊断逻辑。
 */
export enum SleepQuality {
  /** 良好（连续、深睡） */
  GOOD = 'good',
  /** 一般（中途易醒一次） */
  AVERAGE = 'average',
  /** 较差（频繁醒、哭闹） */
  POOR = 'poor',
}
