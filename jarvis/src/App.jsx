import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRouter from './router';
import { ThemeProvider } from './context/ThemeContext';
import { JarvisProvider } from './context/JarvisContext';
import './styles/global.css';

function App() {
  return (
    <ThemeProvider>
      <JarvisProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </JarvisProvider>
    </ThemeProvider>
  );
}

export default App;
