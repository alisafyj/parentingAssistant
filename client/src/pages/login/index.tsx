import { Text, View } from '@tarojs/components'
import { switchTab } from '@tarojs/taro'
import { Button } from '@nutui/nutui-react-taro'

/**
 * 登录占位页：实际一键登录请在获取 wx.login + getPhoneNumber 后调用 useAppContext().loginWithWeChat
 */
export default function LoginPage() {
  return (
    <View style={{ padding: 24 }}>
      <Text>登录页（请在此处接入微信授权按钮与 loginWithWeChat）</Text>
      <Button
        type="primary"
        style={{ marginTop: 16 }}
        onClick={() => {
          void switchTab({ url: '/pages/index/index' })
        }}
      >
        跳过并进入首页（开发用）
      </Button>
    </View>
  )
}
