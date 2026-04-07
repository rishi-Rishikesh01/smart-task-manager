import { Platform } from 'react-native';

const tintColorLight = '#6366f1'; // Indigo 500
const tintColorDark = '#818cf8'; // Indigo 400

export const Colors = {
  light: {
    primary: '#6366f1',
    secondary: '#ec4899', // Pink 500
    background: '#f8fafc',
    paper: '#ffffff',
    text: '#0f172a',
    textMuted: '#64748b',
    tint: tintColorLight,
    icon: '#64748b',
    tabIconDefault: '#94a3b8',
    tabIconSelected: tintColorLight,
    border: '#e2e8f0',
    error: '#ef4444',
    success: '#10b981',
  },
  dark: {
    primary: '#818cf8',
    secondary: '#f472b6',
    background: '#0f172a',
    paper: '#1e293b',
    text: '#f8fafc',
    textMuted: '#94a3b8',
    tint: tintColorDark,
    icon: '#94a3b8',
    tabIconDefault: '#64748b',
    tabIconSelected: tintColorDark,
    border: '#334155',
    error: '#f87171',
    success: '#34d399',
  },
};

export const UI = {
  borderRadius: 16,
  shadowLight: {
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  shadowDark: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  }
};

export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    serif: 'Georgia',
    mono: 'Courier',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    mono: 'monospace',
  },
});
