import { StatusBar } from 'expo-status-bar'
import {
  Component,
  type ComponentType,
  type ReactNode,
  useEffect,
  useState,
} from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { PermissionGate } from './src/camera/PermissionGate'
import { useLiveUpdates } from './src/useLiveUpdates'

/**
 * The camera screen is loaded lazily, so if a native module fails while it
 * loads we can show the error on screen instead of a black screen.
 */
function loadCameraScreen(): { Screen?: ComponentType; error?: string } {
  try {
    const mod = require('./src/camera/CameraScreen') as {
      CameraScreen: ComponentType
    }
    return { Screen: mod.CameraScreen }
  } catch (e) {
    return { error: describe(e) }
  }
}

function describe(e: unknown): string {
  if (e instanceof Error) return `${e.name}: ${e.message}\n\n${e.stack ?? ''}`
  return String(e)
}

function ErrorScreen({ title, message }: { title: string; message: string }) {
  return (
    <ScrollView style={styles.errorRoot} contentContainerStyle={styles.errorBody}>
      <Text style={styles.errorTitle}>{title}</Text>
      <Text style={styles.errorMessage} selectable>
        {message}
      </Text>
    </ScrollView>
  )
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null }
  static getDerivedStateFromError(e: unknown) {
    return { error: describe(e) }
  }
  render() {
    if (this.state.error) {
      return <ErrorScreen title="Something broke" message={this.state.error} />
    }
    return this.props.children
  }
}

function CameraRoute() {
  const [loaded] = useState(loadCameraScreen)
  if (loaded.error || !loaded.Screen) {
    return (
      <ErrorScreen
        title="Camera failed to load"
        message={loaded.error ?? 'Unknown error'}
      />
    )
  }
  const Screen = loaded.Screen
  return <Screen />
}

export default function App() {
  const [fatal, setFatal] = useState<string | null>(null)
  useLiveUpdates()

  // Show uncaught JS errors on screen instead of a silent black screen.
  useEffect(() => {
    const handler = (e: unknown) => setFatal(describe(e))
    ErrorUtils.setGlobalHandler(handler)
  }, [])

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {fatal ? (
        <ErrorScreen title="App error" message={fatal} />
      ) : (
        <ErrorBoundary>
          <PermissionGate>
            <CameraRoute />
          </PermissionGate>
        </ErrorBoundary>
      )}
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  errorRoot: { flex: 1, backgroundColor: '#1a0f0f' },
  errorBody: { padding: 24, paddingTop: 64, gap: 12 },
  errorTitle: { color: '#fff', fontSize: 20, fontWeight: '500' },
  errorMessage: { color: '#ffb4a8', fontSize: 12, lineHeight: 18 },
})
