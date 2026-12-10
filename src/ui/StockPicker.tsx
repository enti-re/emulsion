import * as Haptics from 'expo-haptics'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { STOCKS, type FilmStock } from '../engine/stocks'

interface Props {
  selected: FilmStock
  onSelect: (stock: FilmStock) => void
}

/** A horizontal strip of film canisters. */
export function StockPicker({ selected, onSelect }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {STOCKS.map((stock) => {
        const active = stock.id === selected.id
        return (
          <Pressable
            key={stock.id}
            accessibilityRole="button"
            accessibilityLabel={`${stock.name}, ${stock.note}`}
            accessibilityState={{ selected: active }}
            onPress={() => {
              Haptics.selectionAsync()
              onSelect(stock)
            }}
            style={[styles.chip, active && styles.chipActive]}
          >
            <View style={[styles.swatch, { backgroundColor: stock.swatch }]} />
            <Text style={[styles.name, active && styles.nameActive]}>
              {stock.name}
            </Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  chipActive: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderColor: 'rgba(255,255,255,0.6)',
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  name: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    letterSpacing: 0.3,
  },
  nameActive: {
    color: '#fff',
  },
})
