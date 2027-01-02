import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const RESET_KEYS = [
  'pv_player_profile_v1',
  'pv_car_customizations_v2',
  'track_race_best_times_v1',
  'track_race_ghost_v1',
  'pv_settings_v1',
];

try {
  for (const key of RESET_KEYS) {
    localStorage.removeItem(key);
  }
} catch {
  // ignore storage errors in restricted contexts
}

createRoot(document.getElementById('root')!).render(<App />);
