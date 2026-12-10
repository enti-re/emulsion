import {
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
} from '@shopify/react-native-skia'
import * as Haptics from 'expo-haptics'
import { Asset, requestPermissionsAsync } from 'expo-media-library'
import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { usePhotoOutput } from 'react-native-vision-camera'
import { SkiaCamera } from 'react-native-vision-camera-skia'
import { developPhoto } from '../engine/develop'
import { FILM_EFFECT, packUniforms } from '../engine/filmShader'
import { DEFAULT_STOCK, type FilmStock } from '../engine/stocks'
import { StockPicker } from '../ui/StockPicker'

// One paint, reused for every preview frame.
const previewPaint = Skia.Paint()

export function CameraScreen() {
  const insets = useSafeAreaInsets()
  const [stock, setStock] = useState<FilmStock>(DEFAULT_STOCK)
  const [busy, setBusy] = useState(false)
  const [lastSaved, setLastSaved] = useState<string | null>(null)

  // The camera thread reads the current stock from here on every frame.
  const stockSV = useSharedValue<FilmStock>(DEFAULT_STOCK)

  const photoOutput = usePhotoOutput({ qualityPrioritization: 'quality' })

  const onSelectStock = useCallback(
    (next: FilmStock) => {
      setStock(next)
      stockSV.value = next
    },
    [stockSV],
  )

  const onShutter = useCallback(async () => {
    if (busy) return
    setBusy(true)
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    try {
      const photo = await photoOutput.capturePhoto({}, {})
      const bytes = await photo.getFileDataAsync()
      const orientation = photo.orientation
      const sensorWidth = photo.width
      photo.dispose()

      const uri = await developPhoto({ bytes, orientation, sensorWidth, stock })

      const permission = await requestPermissionsAsync(true)
      if (permission.granted) {
        await Asset.create(uri)
        setLastSaved(stock.name)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      }
    } catch (e) {
      console.error('Capture failed', e)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    } finally {
      setBusy(false)
    }
  }, [busy, photoOutput, stock])

  return (
    <View style={styles.root}>
      <SkiaCamera
        style={styles.preview}
        device="back"
        isActive={true}
        outputs={[photoOutput]}
        onFrame={(frame, render) => {
          'worklet'
          const current = stockSV.value
          const uniforms = packUniforms(
            current,
            frame.width,
            frame.height,
            frame.timestamp,
          )
          render(({ canvas, frameTexture }) => {
            const imageShader = frameTexture.makeShaderOptions(
              TileMode.Clamp,
              TileMode.Clamp,
              FilterMode.Linear,
              MipmapMode.None,
            )
            const shader = FILM_EFFECT.makeShaderWithChildren(uniforms, [
              imageShader,
            ])
            previewPaint.setShader(shader)
            canvas.drawImage(frameTexture, 0, 0, previewPaint)
          })
          frame.dispose()
        }}
      />

      <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.brand}>EMULSION</Text>
        <Text style={styles.stockLabel}>
          {stock.name} · {stock.note}
        </Text>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]}>
        <StockPicker selected={stock} onSelect={onSelectStock} />
        <View style={styles.controls}>
          <Text style={styles.saved} numberOfLines={1}>
            {lastSaved ? `Saved on ${lastSaved}` : ' '}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Take photo"
            onPress={onShutter}
            disabled={busy}
            style={({ pressed }) => [
              styles.shutter,
              pressed && styles.shutterPressed,
            ]}
          >
            {busy ? (
              <ActivityIndicator color="#111" />
            ) : (
              <View style={styles.shutterInner} />
            )}
          </Pressable>
          <View style={styles.spacer} />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0b0b0b' },
  preview: StyleSheet.absoluteFill,
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 6,
  },
  brand: {
    color: '#fff',
    fontSize: 12,
    letterSpacing: 4,
    fontWeight: '500',
  },
  stockLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: 20,
    paddingTop: 16,
    backgroundColor: 'rgba(11,11,11,0.55)',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  saved: {
    flex: 1,
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterPressed: { transform: [{ scale: 0.94 }] },
  shutterInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#f4f1ea',
  },
  spacer: { flex: 1 },
})
