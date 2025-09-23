import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/EColor.png";

export default function BuscarFolio() {
  const [folio, setFolio] = useState("");
  const [resultado, setResultado] = useState(null);
  const [direccion, setDireccion] = useState("");
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);
  const navigate = useNavigate();

  const buscarFolio = async () => {
  
    if (!folio.trim() || !/^([A-Z]{2})-?(\d{5})$/.test(folio)) {
      setError("Formato de folio inválido. Ej: IN21 o AP3005");
      return;
    }

    setSearched(true);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`https://sasp-gala.138.201.173.117.nip.io/api/folio/${folio}`);
      const data = await res.json();

      if (data.length > 0) {
        if (resultado) setHistorial((prev) => [...prev, resultado]);
        setResultado(data[0]);
      } else {
        setResultado(null);
      }
    } catch (err) {
      setError("Error al conectarse con el servidor");
      setResultado(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!resultado) return;

    setDireccion("");

    const fetchDireccion = async () => {
      try {
        const { lat, lng } = resultado;
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
        );
        const geoData = await geoRes.json();
        setDireccion(geoData.display_name || "—");
      } catch {
        setDireccion("No se pudo obtener la dirección");
      }
    };

    fetchDireccion();
  }, [resultado]);

  const regresar = () => {
    if (historial.length > 0) {
      const anterior = historial[historial.length - 1];
      setResultado(anterior);
      setHistorial((prev) => prev.slice(0, -1));
    }
  };

  const manejarEnter = (e) => {
    if (e.key === "Enter") buscarFolio();
  };

  const renderEstatus = (estatus) => {
    const esFinalizado = estatus === "Finalizado";
    const bg = esFinalizado ? "bg-green-100" : "bg-yellow-100";
    const text = esFinalizado ? "text-green-700" : "text-yellow-700";
    const label = esFinalizado ? "Atendido" : "Pendiente";
    return (
      <span
        className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${bg} ${text}`}
      >
        {label}
      </span>
    );
  };

  const formatearFecha = (fechaStr) => {
    const fecha = new Date(fechaStr);
    const opciones = {
      timeZone: "America/Mexico_City",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    };
    return new Intl.DateTimeFormat("es-MX", opciones).format(fecha);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] p-6 text-gray-800 flex flex-col items-center relative">
      <img src={logo} alt="Energie Consultores" className="w-40 mb-4" />
      <h1 className="text-3xl font-bold mb-6 text-center">Buscar Reporte por Folio</h1>

      <div className="flex flex-col md:flex-row items-center gap-2 mb-6">
        <input
          type="text"
          placeholder="Ej. AP123"
          value={folio}
          onChange={(e) => setFolio(e.target.value.toUpperCase())}
          onKeyDown={manejarEnter}
          className="p-3 rounded-md text-black w-64"
        />
        <button
          onClick={buscarFolio}
          className="bg-orange-500 hover:bg-orange-600 px-6 py-3 rounded-md font-semibold"
        >
          Buscar
        </button>
        {historial.length > 0 && (
          <button
            onClick={regresar}
            className="bg-gray-300 hover:bg-gray-400 text-black px-4 py-2 rounded-md text-sm"
          >
            ⬅ Regresar
          </button>
        )}
      </div>

      {loading && <p className="text-center">Buscando...</p>}
      {error && <p className="text-red-500 text-center">{error}</p>}

      {resultado ? (
        <div className="bg-white text-black p-6 rounded-md shadow-lg w-full max-w-md">
          <h2 className="text-xl font-bold mb-4">Resultado del Reporte</h2>
          <p><strong>Folio:</strong> {resultado.folio}</p>
          <p><strong>Tipo de incidente:</strong> {resultado.tipo_nombre}</p>
          <p><strong>Estatus:</strong> {renderEstatus(resultado.estatus)}</p>
          <p><strong>Descripción:</strong> {resultado.descripcion}</p>
          <p><strong>Latitud:</strong> {resultado.lat}</p>
          <p><strong>Longitud:</strong> {resultado.lng}</p>
          <p><strong>Dirección:</strong> {direccion}</p>
          <p><strong>Clave Punto:</strong> {resultado.clave}</p>
          <p><strong>Fecha:</strong> {formatearFecha(resultado.fecha)}</p>
        </div>
      ) : (
        !loading && searched && (
          <p className="text-center text-sm">No hay resultados</p>
        )
      )}

      <button
        onClick={() => navigate("/inicio")}
        className="fixed bottom-6 right-6 bg-[#392A93] hover:bg-[#2f2375] text-white font-bold py-3 px-6 rounded-full shadow-lg transition-all"
      >
        ⬅ Volver al inicio
      </button>
    </div>
  );
}