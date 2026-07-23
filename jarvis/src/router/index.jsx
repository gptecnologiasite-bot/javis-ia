import React from 'react';
import { Routes, Route } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import Dashboard from '../pages/Dashboard';
import Voice from '../pages/Voice';
import AI from '../pages/AI';
import Cameras from '../pages/Cameras';
import Devices from '../pages/Devices';
import Lights from '../pages/Lights';
import Weather from '../pages/Weather';
import Network from '../pages/Network';
import Security from '../pages/Security';
import Logs from '../pages/Logs';
import Settings from '../pages/Settings';
import About from '../pages/About';

const AppRouter = () => {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="voice" element={<Voice />} />
        <Route path="ai" element={<AI />} />
        <Route path="cameras" element={<Cameras />} />
        <Route path="devices" element={<Devices />} />
        <Route path="lights" element={<Lights />} />
        <Route path="weather" element={<Weather />} />
        <Route path="network" element={<Network />} />
        <Route path="security" element={<Security />} />
        <Route path="logs" element={<Logs />} />
        <Route path="settings" element={<Settings />} />
        <Route path="about" element={<About />} />
      </Route>
    </Routes>
  );
};

export default AppRouter;
