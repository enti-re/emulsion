import type { ReactNode } from 'react'
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { useCameraPermission } from 'react-native-vision-camera'

/** Shows its children only once camera access is granted. */
export function PermissionGate({ children }: { children: ReactNode }) {
  const { hasPermission, canRequestPermission, requestPermission } =
    useCameraPermission()

  if (hasPermission) return <>{children}</>

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Load the camera</Text>
      <Text style={styles.body}>
        Emulsion needs your camera to shoot on film. Photos stay on your phone.
      </Text>
      <Pressable
        accessibilityRole="button"
        style={styles.button}
        onPress={() =>
          canRequestPermission ? requestPermission() : Linking.openSettings()
        }
      >
        <Text style={styles.buttonText}>
          {canRequestPermission ? 'Allow camera' : 'Open settings'}
        </Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0b0b0b',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  title: { color: '#fff', fontSize: 22, fontWeight: '500' },
  body: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  button: {
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 999,
    backgroundColor: '#f4f1ea',
  },
  buttonText: { color: '#111', fontSize: 15, fontWeight: '500' },
})
