import * as Haptics from 'expo-haptics'
import { Pressable, StyleSheet, Text, View } from 'react-native'

interface Props {
  presets: number[]
  /** Current zoom, rounded for display. */
  value: number
  onSelect: (zoom: number) => void
}

function format(z: number): string {
  const rounded = Math.round(z * 10) / 10
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1)
}

/** Pixel-style zoom chips: 0.5× 1× 2× 5×. The active chip shows the live value. */
export function ZoomControls({ presets, value, onSelect }: Props) {
  // The active chip is the largest preset at or below the current zoom.
  let activeIndex = 0
  presets.forEach((p, i) => {
    if (value >= p - 0.05) activeIndex = i
  })

  return (
    <View style={styles.row}>
      {presets.map((preset, i) => {
        const active = i === activeIndex
        const text = active ? `${format(value)}×` : format(preset)
        return (
          <Pressable
            key={preset}
            accessibilityRole="button"
            accessibilityLabel={`Zoom ${format(preset)} times`}
            accessibilityState={{ selected: active }}
            hitSlop={6}
            onPress={() => {
              Haptics.selectionAsync()
              onSelect(preset)
            }}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.text, active && styles.textActive]}>{text}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignSelf: 'center',
    gap: 6,
    padding: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  chip: {
    minWidth: 36,
    height: 36,
    paddingHorizontal: 6,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  text: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '500',
  },
  textActive: {
    color: '#f4d37a',
  },
})
