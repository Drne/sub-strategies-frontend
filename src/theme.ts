import { createGlobalStyle } from 'styled-components';

export const theme = {
  colors: {
    bg: '#06141f',
    panel: '#0b2233',
    panelAlt: '#0f2d42',
    border: '#1d4a66',
    text: '#d6eef7',
    muted: '#7fa6b8',
    accent: '#3ee6c1',
    accentDim: '#1f7f6b',
    danger: '#ff5d5d',
    warn: '#ffb547',
    info: '#5cc8ff',
    mine: '#ffd84d',
    water: '#0a2a3d',
    waterEdge: '#123d57',
  },
  radius: '8px',
  mobile: '@media (max-width: 800px)',
};

export type Theme = typeof theme;

export const GlobalStyle = createGlobalStyle`
  *, *::before, *::after { box-sizing: border-box; }
  html, body, #root { height: 100%; margin: 0; }
  body {
    background: ${theme.colors.bg};
    color: ${theme.colors.text};
    font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
    font-size: 14px;
    -webkit-font-smoothing: antialiased;
    overscroll-behavior: none;
  }
  button, input, select { font: inherit; color: inherit; }
  a { color: ${theme.colors.accent}; }
  code { font-family: ui-monospace, 'SFMono-Regular', Menlo, monospace; font-size: 12px; }
`;
