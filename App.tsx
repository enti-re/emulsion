import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { CameraScreen } from './src/camera/CameraScreen'
import { PermissionGate } from './src/camera/PermissionGate'

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <PermissionGate>
        <CameraScreen />
      </PermissionGate>
    </SafeAreaProvider>
  )
}
