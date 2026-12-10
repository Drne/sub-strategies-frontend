import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from 'styled-components';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import PlayPage from './pages/PlayPage';
import { GlobalStyle, theme } from './theme';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <HashRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/play/:lobbyId/:playerId" element={<PlayPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ThemeProvider>
  );
}
