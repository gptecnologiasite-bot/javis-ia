import React, { useContext } from 'react';
import { JarvisContext } from '../context/JarvisContext';
import { Lightbulb, Power } from 'lucide-react';
import './PageStyles.css';

const Lights = () => {
  const { devices, toggleDevice } = useContext(JarvisContext);

  const lightList = [
    { id: 'livingRoom', name: 'Luz da Sala', state: devices.lights.livingRoom },
    { id: 'kitchen', name: 'Luz da Cozinha', state: devices.lights.kitchen },
    { id: 'bedroom', name: 'Luz do Quarto', state: devices.lights.bedroom },
    { id: 'garage', name: 'Luz da Garagem', state: devices.lights.garage }
  ];

  return (
    <div className="page-wrapper">
      <h2 className="page-title text-gradient">Controle de Iluminação</h2>
      <p className="page-subtitle">Gerencie os pontos de luz da residência.</p>

      <div className="card-grid">
        {lightList.map((light) => (
          <div key={light.id} className={`device-card glass-panel ${light.state ? 'active-card' : ''}`}>
            <div className="card-header">
              <Lightbulb size={32} className="card-icon" />
              <button 
                className={`power-button ${light.state ? 'on' : 'off'}`} 
                onClick={() => toggleDevice('lights', light.id)}
              >
                <Power size={20} />
              </button>
            </div>
            <div className="card-info">
              <h3>{light.name}</h3>
              <p className="status-text">{light.state ? 'Acesa (100%)' : 'Apagada'}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Lights;
