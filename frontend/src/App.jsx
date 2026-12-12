import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import AirQuality from './pages/AirQuality';
import MapPage from './pages/MapPage';
import History from './pages/History';
import Assistant from './pages/Assistant';
import About from './pages/About';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="air-quality" element={<AirQuality />} />
            <Route path="map" element={<MapPage />} />
            <Route path="history" element={<History />} />
            <Route path="assistant" element={<Assistant />} />
            <Route path="about" element={<About />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
