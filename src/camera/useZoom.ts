import { useCallback, useMemo, useRef, useState } from 'react'
import type { GestureResponderEvent } from 'react-native'
import { useSharedValue, withTiming } from 'react-native-reanimated'
import type { CameraDevice } from 'react-native-vision-camera'

const MAX_USEFUL_ZOOM = 10

function touchDistance(e: GestureResponderEvent): number | null {
  const t = e.nativeEvent.touches
  if (t.length < 2) return null
  const dx = t[0].pageX - t[1].pageX
  const dy = t[0].pageY - t[1].pageY
  return Math.hypot(dx, dy)
}

/**
 * Zoom state for the camera: a Reanimated shared value the camera reads
 * directly (so pinching is smooth), quick presets like the Pixel camera
 * (0.5×, 1×, 2×, 5×), and touch handlers for pinch-to-zoom.
 */
export function useZoom(device: CameraDevice | undefined) {
  const minZoom = device?.minZoom ?? 1
  const maxZoom = Math.min(device?.maxZoom ?? MAX_USEFUL_ZOOM, MAX_USEFUL_ZOOM)

  const zoom = useSharedValue(1)
  const [label, setLabel] = useState(1)

  const presets = useMemo(() => {
    const list: number[] = []
    if (minZoom < 0.95) list.push(Math.round(minZoom * 10) / 10) // ultra-wide
    list.push(1)
    if (maxZoom >= 2) list.push(2)
    if (maxZoom >= 5) list.push(5)
    return list
  }, [minZoom, maxZoom])

  const clamp = useCallback(
    (z: number) => Math.min(maxZoom, Math.max(minZoom, z)),
    [minZoom, maxZoom],
  )

  const setPreset = useCallback(
    (z: number) => {
      const target = clamp(z)
      zoom.value = withTiming(target, { duration: 220 })
      setLabel(target)
    },
    [clamp, zoom],
  )

  // Pinch-to-zoom with plain touch events (no extra native library needed).
  const pinch = useRef<{ startDistance: number; startZoom: number } | null>(null)

  const onTouchMove = useCallback(
    (e: GestureResponderEvent) => {
      const d = touchDistance(e)
      if (d == null) return
      if (pinch.current == null) {
        pinch.current = { startDistance: d, startZoom: zoom.value }
        return
      }
      const next = clamp(
        pinch.current.startZoom * (d / pinch.current.startDistance),
      )
      zoom.value = next
      setLabel(Math.round(next * 10) / 10)
    },
    [clamp, zoom],
  )

  const onTouchEnd = useCallback((e: GestureResponderEvent) => {
    if (e.nativeEvent.touches.length < 2) pinch.current = null
  }, [])

  return {
    zoom,
    label,
    presets,
    setPreset,
    pinchHandlers: {
      onTouchMove,
      onTouchEnd,
      onTouchCancel: onTouchEnd,
    },
  }
}
