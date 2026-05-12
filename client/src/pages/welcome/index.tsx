import { Text, View } from '@tarojs/components'
import { navigateTo } from '@tarojs/taro'
import { Button } from '@nutui/nutui-react-taro'

/** 启动占位页：可改为价值传递页后再接微信登录 */
export default function WelcomePage() {
  return (
    <View style={{ padding: 24 }}>
      <Text>欢迎使用小周育儿</Text>
      <Button
        type="primary"
        style={{ marginTop: 16 }}
        onClick={() => {
          void navigateTo({ url: '/pages/login/index' })
        }}
      >
        去登录
      </Button>
    </View>
  )
}
