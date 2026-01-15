'use client';

import { MapContainer, TileLayer, Marker, Popup, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import Link from 'next/link';

const createWeatherIcon = (condicao) => {
    let emoji = '☀️';
    if (condicao === 'Rain') emoji = '🌧️';
    if (condicao === 'Thunderstorm') emoji = '🌩️';
    if (condicao === 'Clouds') emoji = '☁️';
    if (condicao === 'Drizzle') emoji = '🌦️';
    
    return L.divIcon({
        className: 'custom-icon',
        html: `<div style="font-size: 28px; filter: drop-shadow(0 0 4px rgba(0,0,0,0.5)); transition: transform 0.2s;">${emoji}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
    });
};

export default function Map({ cities }) {
    const center = [-22.5, -48.0]; 

    return (
        <MapContainer center={center} zoom={7} style={{ height: '100%', width: '100%', borderRadius: '12px' }}>
            <TileLayer
                attribution='&copy; OpenStreetMap'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />
            {cities.map((city, idx) => (
                <Marker 
                    key={idx} 
                    position={[city.lat, city.lon]} 
                    icon={createWeatherIcon(city.condicao)}
                >
                    {/* ISSO RESOLVE O HOVER (MOUSE EM CIMA) */}
                    <Tooltip direction="top" offset={[0, -20]} opacity={1}>
                        <div className="text-center font-bold">
                            {city.nome}<br/>
                            🌬️ Vento: {city.vento_speed} km/h
                        </div>
                    </Tooltip>

                    <Popup>
                        <div className="text-slate-900 min-w-[150px]">
                            <strong className="text-lg border-b border-gray-300 block mb-2 pb-1">{city.nome}</strong>
                            <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                                <span>🌡️ {city.temp}°C</span>
                                <span>💧 {city.mm_chuva}mm</span>
                                <span className="col-span-2">🌬️ Vento: {city.vento_speed} km/h</span>
                            </div>
                            {/* BOTÃO DE REDIRECIONAMENTO */}
                            <a 
                                href={`/cidade/${encodeURIComponent(city.nome)}`}
                                className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-2 rounded text-sm transition-colors"
                            >
                                Ver Análise Completa →
                            </a>
                        </div>
                    </Popup>
                </Marker>
            ))}
        </MapContainer>
    );
}