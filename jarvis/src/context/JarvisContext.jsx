import React, { createContext, useState, useEffect, useCallback } from 'react';

export const JarvisContext = createContext();

export const JarvisProvider = ({ children }) => {
  const [isListening, setIsListening] = useState(false);
  const [lastCommand, setLastCommand] = useState(null);
  const [systemStatus, setSystemStatus] = useState('online');

  const [devices, setDevices] = useState({
    lights: { livingRoom: false, kitchen: false, bedroom: false, garage: false, all: false },
    tvs: { livingRoom: false },
    fans: { livingRoom: false },
    ac: { livingRoom: false, temperature: 24 },
    sockets: { socket1: false },
  });

  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback((message, type = 'info') => {
    setNotifications(prev => [...prev, { id: Date.now(), message, type, time: new Date() }]);
  }, []);

  useEffect(() => {
    addNotification('Sistema JARVIS online. Aguardando comandos.', 'info');
  }, [addNotification]);

  const toggleDevice = useCallback((category, deviceId) => {
    setDevices(prev => {
      const group = prev[category];
      if (!group || !(deviceId in group)) return prev;

      return {
        ...prev,
        [category]: {
          ...group,
          [deviceId]: !group[deviceId],
        },
      };
    });
  }, []);

  return (
    <JarvisContext.Provider value={{
      isListening, setIsListening,
      lastCommand, setLastCommand,
      systemStatus, setSystemStatus,
      devices, toggleDevice, setDevices,
      notifications, addNotification,
    }}>
      {children}
    </JarvisContext.Provider>
  );
};
