'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import axios from 'axios';
import Link from 'next/link';
import { 
  CloudRain, AlertOctagon, Wifi, Map as MapIcon, Activity, RefreshCw,
  Zap, Wind, TrendingUp, ArrowRight, AlertTriangle, Search, XCircle
} from 'lucide-react';

const MapWithNoSSR = dynamic(() => import('../components/Map'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-slate-800/50 animate-pulse rounded-2xl flex flex-col items-center justify-center text-slate-500 border border-slate-700/50">
      <MapIcon size={48} className="mb-4 opacity-50"/>
      <span className="text-sm font-medium tracking-wider">CARREGANDO MAPA SATÉLITE...</span>
    </div>
  )
});

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState('');
  const [ranking, setRanking] = useState([]);
  
  // --- NOVO: ESTADO DA BUSCA ---
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredRanking, setFilteredRanking] = useState([]);
  const [filteredMapData, setFilteredMapData] = useState([]);

  const fetchData = async () => {
    try {
      const res = await axios.get('http://172.29.5.3:3001/api/dashboard');
      const rawData = res.data;
      
      const citiesWithRisk = rawData.mapData.map(city => {
          let score = 0;
          if (city.condicao === 'Thunderstorm') score += 50;
          if (city.condicao === 'Rain') score += 30;
          if (city.condicao === 'Drizzle') score += 10;
          score += (parseFloat(city.vento_speed) * 1.5);
          score += (parseFloat(city.mm_chuva) * 2);
          if (score > 100) score = 100;
          return { ...city, riskScore: Math.floor(score) };
      });

      const sortedCities = citiesWithRisk.sort((a, b) => b.riskScore - a.riskScore);

      setData(rawData);
      setRanking(sortedCities); // Guarda lista completa
      
      // Inicializa os filtrados com o padrão (Top 10 e Mapa Completo)
      if (searchTerm === '') {
          setFilteredRanking(sortedCities.slice(0, 10));
          setFilteredMapData(rawData.mapData);
      }
      
      setLoading(false);
      setLastUpdate(new Date().toLocaleTimeString());
    } catch (error) {
      console.error("Erro de conexão", error);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  // --- LÓGICA DE FILTRO EM TEMPO REAL ---
  useEffect(() => {
      if (!data) return;

      if (searchTerm.trim() === '') {
          // Se busca vazia, mostra Top 10 Críticos e Mapa Inteiro
          setFilteredRanking(ranking.slice(0, 10));
          setFilteredMapData(data.mapData);
      } else {
          // Se tem busca, filtra ranking e mapa
          const lowerTerm = searchTerm.toLowerCase();
          const filtered = ranking.filter(c => c.nome.toLowerCase().includes(lowerTerm));
          
          setFilteredRanking(filtered);
          setFilteredMapData(filtered); // Mapa mostra só a cidade buscada
      }
  }, [searchTerm, data, ranking]);

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0a0f1e] text-white">
      <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
      <h2 className="mt-6 text-sm font-bold tracking-[0.2em] text-slate-400 animate-pulse">CARREGANDO CENTRO DE COMANDO...</h2>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#0a0f1e] p-4 md:p-6 relative overflow-hidden font-sans">
      <div className="fixed top-[-20%] left-[-10%] w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="relative z-10 max-w-[1920px] mx-auto">
        
        {/* HEADER */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Activity className="text-blue-500" size={32} />
              <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
                ISP MONITOR <span className="text-blue-500">PRO</span>
              </h1>
            </div>
            <p className="text-slate-400 text-sm pl-1">Centro de Comando de Operações e Clima - SP</p>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
            
            {/* BARRA DE BUSCA (NOVIDADE) */}
            <div className="relative w-full md:w-80 group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
                </div>
                <input
                    type="text"
                    className="block w-full pl-10 pr-3 py-2.5 border border-slate-700 rounded-xl leading-5 bg-slate-800/50 text-slate-300 placeholder-slate-500 focus:outline-none focus:bg-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 sm:text-sm transition-all shadow-lg"
                    placeholder="Buscar cidade (ex: Campinas)..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                    <button 
                        onClick={() => setSearchTerm('')}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-white"
                    >
                        <XCircle size={18} />
                    </button>
                )}
            </div>

            <div className="flex items-center gap-3 bg-slate-800/40 backdrop-blur-md p-2 rounded-xl border border-slate-700/50">
              <span className="text-xs text-slate-400 px-2 flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                SISTEMA ONLINE
              </span>
              <div className="h-4 w-[1px] bg-slate-700"></div>
              <span className="text-xs text-slate-300 font-mono flex items-center gap-2">
                <RefreshCw size={12} className="text-blue-400"/>
                {lastUpdate}
              </span>
            </div>
          </div>
        </header>

        {/* KPI CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <StatCard title="Total Monitorado" value={data.kpis.total} icon={<MapIcon size={24} className="text-white"/>} bg="from-blue-600 to-blue-800" />
          <StatCard title="Operação Normal" value={data.kpis.normal} icon={<Wifi size={24} className="text-white"/>} bg="from-emerald-600 to-emerald-800" />
          <StatCard title="Instabilidade / Chuva" value={data.kpis.chovendo} icon={<CloudRain size={24} className="text-white"/>} bg="from-amber-500 to-orange-700" />
          <StatCard title="Alerta Crítico" value={data.kpis.critico} icon={<AlertOctagon size={24} className="text-white"/>} bg="from-rose-600 to-red-800" isAlert={data.kpis.critico > 0} />
        </div>

        {/* LAYOUT PRINCIPAL */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[750px]">
          
          {/* MAPA */}
          <div className="lg:col-span-2 bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-4 shadow-2xl relative flex flex-col">
             <div className="absolute top-6 left-6 z-[400] bg-slate-900/90 backdrop-blur border border-slate-700 px-4 py-3 rounded-xl shadow-lg flex items-center justify-between min-w-[200px]">
                <h3 className="text-white font-bold text-sm flex items-center gap-2">
                  <MapIcon size={14} className="text-blue-400"/> {searchTerm ? `Filtrando: ${searchTerm}` : 'Visão Geral'}
                </h3>
                {searchTerm && <span className="text-xs text-slate-400 ml-2">{filteredMapData.length} encontrados</span>}
             </div>
             <div className="flex-1 rounded-2xl overflow-hidden border border-slate-800 relative z-0">
                <MapWithNoSSR cities={filteredMapData} />
             </div>
          </div>

          {/* LISTA DE CIDADES (RANKING OU BUSCA) */}
          <div className="lg:col-span-1 bg-slate-900/80 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-6 shadow-2xl overflow-hidden flex flex-col">
            
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                    {searchTerm ? <Search className="text-blue-500"/> : <AlertTriangle className="text-yellow-500" />} 
                    {searchTerm ? 'RESULTADOS DA BUSCA' : 'TOP OFFENDERS'}
                </h2>
                {!searchTerm && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-800 px-2 py-1 rounded">
                        Prioridade
                    </span>
                )}
            </div>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                {filteredRanking.length === 0 ? (
                    <div className="text-center text-slate-500 py-10">
                        <Search size={48} className="mx-auto mb-2 opacity-20"/>
                        <p>Nenhuma cidade encontrada com "{searchTerm}"</p>
                    </div>
                ) : (
                    filteredRanking.map((city, index) => (
                        <Link 
                            href={`/cidade/${encodeURIComponent(city.nome)}`} 
                            key={index}
                            className="block group"
                        >
                            <div className={`p-4 rounded-xl border transition-all duration-300 relative overflow-hidden hover:translate-x-1 ${
                                city.riskScore > 70 
                                    ? 'bg-red-500/10 border-red-500/30 hover:bg-red-500/20' 
                                    : city.riskScore > 40 
                                        ? 'bg-yellow-500/10 border-yellow-500/30 hover:bg-yellow-500/20' 
                                        : 'bg-slate-800 border-slate-700 hover:bg-slate-750'
                            }`}>
                                <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                                    city.riskScore > 70 ? 'bg-red-500' : city.riskScore > 40 ? 'bg-yellow-500' : 'bg-blue-500'
                                }`}></div>

                                <div className="flex justify-between items-start mb-2 pl-2">
                                    <h3 className="font-bold text-slate-200 group-hover:text-white text-lg">
                                        {city.nome}
                                    </h3>
                                    <div className="flex items-center gap-1">
                                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                                            city.riskScore > 70 ? 'bg-red-500 text-white' : 'bg-slate-700 text-slate-300'
                                        }`}>
                                            Score: {city.riskScore}
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2 pl-2 text-sm text-slate-400">
                                    <div className="flex items-center gap-2">
                                        <CloudRain size={14} className={city.mm_chuva > 0 ? "text-blue-400" : "text-slate-600"}/>
                                        <span>{city.mm_chuva} mm</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Wind size={14} className={city.vento_speed > 20 ? "text-slate-200" : "text-slate-600"}/>
                                        <span>{city.vento_speed} km/h</span>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))
                )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function StatCard({ title, value, icon, bg, isAlert }) {
  return (
    <div className="relative overflow-hidden rounded-2xl p-5 border border-slate-700/50 bg-slate-800/40 backdrop-blur-sm">
      <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${bg} opacity-20 blur-xl rounded-full -mr-5 -mt-5`}></div>
      <div className="relative z-10 flex justify-between items-start">
        <div>
          <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">{title}</h3>
          <div className={`text-3xl font-black ${isAlert ? 'text-red-400 animate-pulse' : 'text-white'}`}>
            {value}
          </div>
        </div>
        <div className={`p-2.5 rounded-xl bg-gradient-to-br ${bg} shadow-lg`}>
          {icon}
        </div>
      </div>
    </div>
  );
}