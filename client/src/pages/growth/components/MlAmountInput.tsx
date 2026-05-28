/**
 * 喂养记录 - 奶量数字输入框（ml）
 * 用于配方奶、瓶喂母乳等需精确填写毫升数的场景
 */
import { CompactAmountInput } from './CompactAmountInput'

export interface MlAmountInputProps {
  value: string
  placeholder?: string
  onChange: (value: string) => void
}

export function MlAmountInput({
  value,
  placeholder = '120',
  onChange,
}: MlAmountInputProps) {
  return (
    <CompactAmountInput
      value={value}
      placeholder={placeholder}
      unit='ml'
      maxlength={4}
      onChange={onChange}
    />
  )
}
