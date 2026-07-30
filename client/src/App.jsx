import { Routes, Route } from 'react-router-dom';
import HostScreen from './pages/HostScreen.jsx';
import Controller from './pages/Controller.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HostScreen />} />
      <Route path="/controller" element={<Controller />} />
      <Route path="*" element={<HostScreen />} />
    </Routes>
  );
}
