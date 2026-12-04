import { registerRootComponent } from 'expo';
import React from 'react';
import RootApp from './App';

let App: React.ComponentType = RootApp;
if (!App) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const RN = require('react-native');
  function StartupErrorFallback() {
    return React.createElement(
      RN.View,
      { style: { flex: 1, backgroundColor: '#1a1a2e', padding: 24, paddingTop: 80 } },
      React.createElement(RN.Text, { style: { fontSize: 20, color: '#e94560', fontWeight: 'bold' } }, 'Startup Error'),
    );
  }
  App = StartupErrorFallback;
}

registerRootComponent(App);
