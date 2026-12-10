import { registerRootComponent } from 'expo'
import { createElement, type ComponentType } from 'react'
import { ScrollView, Text } from 'react-native'

// Load the app inside try/catch: if a native module throws while the app is
// starting, show the error instead of a black screen.
let Root: ComponentType
try {
  Root = (require('./App') as { default: ComponentType }).default
} catch (e) {
  const message =
    e instanceof Error ? `${e.name}: ${e.message}\n\n${e.stack ?? ''}` : String(e)
  Root = () =>
    createElement(
      ScrollView,
      {
        style: { flex: 1, backgroundColor: '#1a0f0f' },
        contentContainerStyle: { padding: 24, paddingTop: 64 },
      },
      createElement(
        Text,
        { style: { color: '#fff', fontSize: 20, marginBottom: 12 } },
        'Startup error',
      ),
      createElement(
        Text,
        { style: { color: '#ffb4a8', fontSize: 12 }, selectable: true },
        message,
      ),
    )
}

registerRootComponent(Root)
