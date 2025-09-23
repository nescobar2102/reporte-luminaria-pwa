import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from "lucide-react";
import logo from '../assets/EColor.png';

export default function VistaInicial() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] text-gray-800 p-6 relative">

      {/* Logo de la empresa */}
      <img
        src={logo}
        alt="Energie Consultores"
        className="w-44 mb-6"
      />

      <h1 className="text-3xl md:text-4xl font-bold mb-10 text-center">
        ¿Qué deseas hacer?
      </h1>

      <div className="flex flex-col md:flex-row gap-6">
         <button
          onClick={() => navigate('/reportes')}
          className="bg-green-500 hover:bg-green-600 transition px-8 py-4 rounded-2xl text-lg font-semibold shadow-md"
        >
          Reportes
        </button>
         <button
          onClick={() => navigate('/reporte-luminaria')}
          className="bg-orange-500 hover:bg-orange-600 transition px-8 py-4 rounded-2xl text-lg font-semibold shadow-md"
        >
          Luminarias
        </button>
        <button
          onClick={() => navigate('/mapa')}
          className="bg-green-500 hover:bg-green-600 transition px-8 py-4 rounded-2xl text-lg font-semibold shadow-md"
        >
          Dar de alta incidencia
        </button> 

        <button
          onClick={() => navigate('/buscar-folio')}
          className="bg-orange-500 hover:bg-orange-600 transition px-8 py-4 rounded-2xl text-lg font-semibold shadow-md"
        >
          Buscar por folio
        </button>
      </div>

      {/* Botón flotante para login */}
      <button
        title="Iniciar sesión"
        onClick={() => navigate('/login')}
        className="fixed bottom-6 right-6 bg-white text-[#0f172a] hover:bg-gray-100 p-4 rounded-full shadow-lg transition"
      >
        <Lock className="w-6 h-6" />
      </button>

    </div>
  );
}