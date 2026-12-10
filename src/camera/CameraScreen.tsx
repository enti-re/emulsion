import {
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
} from '@shopify/react-native-skia'
import * as Haptics from 'expo-haptics'
import { Asset, requestPermissionsAsync } from 'expo-media-library'
import { useCallback, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { usePhotoOutput } from 'react-native-vision-camera'
import { SkiaCamera } from 'react-native-vision-camera-skia'
import { createSynchronizable, scheduleOnRN } from 'react-native-worklets'
import { developPhoto } from '../engine/develop'
import { FILM_EFFECT, packUniforms } from '../engine/filmShader'
import { DEFAULT_STOCK, STOCKS, type FilmStock } from '../engine/stocks'
import { StockPicker } from '../ui/StockPicker'

// One paint, reused for every preview frame.
const previewPaint = Skia.Paint()

export function CameraScreen() {
  const insets = useSafeAreaInsets()
  const [stock, setStock] = useState<FilmStock>(DEFAULT_STOCK)
  const [busy, setBusy] = useState(false)
  const [lastSaved, setLastSaved] = useState<string | null>(null)

  // The camera thread runs in its own worklet runtime. A Synchronizable is the
  // cross-runtime value it can read every frame (Reanimated shared values are
  // not available there). We share the stock's index, plus a film on/off flag.
  const stockIndex = useMemo(
    () => createSynchronizable<number>(STOCKS.indexOf(DEFAULT_STOCK)),
    [],
  )
  const filmOn = useMemo(() => createSynchronizable<boolean>(true), [])
  const [filmEnabled, setFilmEnabled] = useState(true)

  // Diagnostics: frames received and the first preview error, shown on screen.
  const [frames, setFrames] = useState(0)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const onFramesTick = useCallback((n: number) => setFrames(n), [])
  const onPreviewError = useCallback(
    (msg: string) => setPreviewError((prev) => prev ?? msg),
    [],
  )

  const photoOutput = usePhotoOutput({ qualityPrioritization: 'quality' })

  const onSelectStock = useCallback(
    (next: FilmStock) => {
      setStock(next)
      stockIndex.setBlocking(STOCKS.indexOf(next))
    },
    [stockIndex],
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
          const g = globalThis as unknown as { __emulsionFrames?: number }
          const count = (g.__emulsionFrames ?? 0) + 1
          g.__emulsionFrames = count
          if (count % 30 === 1) scheduleOnRN(onFramesTick, count)

          const useFilm = filmOn.getDirty()
          const current = STOCKS[stockIndex.getDirty()] ?? STOCKS[0]
          const width = frame.width
          const height = frame.height
          const time = frame.timestamp
          render(({ canvas, frameTexture }) => {
            if (!useFilm) {
              canvas.drawImage(frameTexture, 0, 0)
              return
            }
            try {
              const imageShader = frameTexture.makeShaderOptions(
                TileMode.Clamp,
                TileMode.Clamp,
                FilterMode.Linear,
                MipmapMode.None,
              )
              const shader = FILM_EFFECT.makeShaderWithChildren(
                packUniforms(current, width, height, time),
                [imageShader],
              )
              previewPaint.setShader(shader)
              canvas.drawImage(frameTexture, 0, 0, previewPaint)
            } catch (e) {
              // Never leave the preview black: draw the plain frame instead.
              canvas.drawImage(frameTexture, 0, 0)
              scheduleOnRN(onPreviewError, String(e))
            }
          })
          frame.dispose()
        }}
      />

      <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.brand}>EMULSION</Text>
        <Text style={styles.stockLabel}>
          {stock.name} · {stock.note}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            const next = !filmEnabled
            setFilmEnabled(next)
            filmOn.setBlocking(next)
          }}
          style={styles.debugPill}
        >
          <Text style={styles.debugText}>
            Film {filmEnabled ? 'on' : 'off'} · frames {frames}
          </Text>
        </Pressable>
        {previewError ? (
          <Text style={styles.errorText} selectable>
            Preview error: {previewError}
          </Text>
        ) : null}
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
  debugPill: {
    marginTop: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  debugText: { color: 'rgba(255,255,255,0.75)', fontSize: 11 },
  errorText: {
    color: '#ffb4a8',
    fontSize: 11,
    paddingHorizontal: 24,
    textAlign: 'center',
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
