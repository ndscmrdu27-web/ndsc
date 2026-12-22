import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { CursorFlare } from './components/Shared/CursorFlare';
import { InaugurationCountdown } from './components/Shared/InaugurationCountdown';
import { SiteIntroOverlay } from './components/Shared/SiteIntroOverlay';
import { WelcomeOverlay } from './components/Shared/WelcomeOverlay';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <CursorFlare />
          <InaugurationCountdown />
          <SiteIntroOverlay />
          <WelcomeOverlay />
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
