 import React, { useEffect, useState, useRef } from 'react';
import { Pie, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import incidentOptions from '../data/incidentOptions';
import { useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import logo from '../assets/EColor.png'; // Logo

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, ChartDataLabels);

export default function GraficasLuminarias() {
  const [reportes, setReportes] = useState([]);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [filtroEstatus, setFiltroEstatus] = useState('todos');
  const [filtroCP, setFiltroCP] = useState('');
  const [tipoSeleccionado, setTipoSeleccionado] = useState('todos');
  const [filtroDescripcion, setFiltroDescripcion] = useState('');
  const [filtroTipoLampara, setFiltroTipoLampara] = useState('todos');
  const [filtroTipoPoste, setFiltroTipoPoste] = useState('todos');
  const navigate = useNavigate();
  const refGraficas = useRef();

  useEffect(() => {
    fetch('https://sasp-gala.138.201.173.117.nip.io/api/reports-luminarias')
      .then(res => res.json())
      .then(data => setReportes(data));
  }, []);

  const tiposUnicos = [...new Set(reportes.map(r => r.tipo_nombre))];
  const tiposLamparaUnicos = [...new Set(reportes.map(r => r.tipo_lampara_nombre).filter(Boolean))];
  const tiposPosteUnicos = [...new Set(reportes.map(r => r.tipo_poste_nombre).filter(Boolean))];
  const descripcionesLuminaria = incidentOptions['LM'] || [];

  const filtrarReportes = () => {
    return reportes.filter(r => {
      const fecha = new Date(r.created_at);
      const d = desde ? new Date(desde) : null;
      const h = hasta ? new Date(hasta) : null;
      const coincideFecha = (!d || fecha >= d) && (!h || fecha <= h);
      const coincideEstatus = filtroEstatus === 'todos' || r.estatus === filtroEstatus;
      const coincideCP = /^\d{5}$/.test(filtroCP) ? r.ubicacion_textual.includes(filtroCP) : true;
      const coincideTipo = tipoSeleccionado === 'todos' || r.tipo_nombre === tipoSeleccionado;
      const coincideDescripcion =
        tipoSeleccionado !== 'Luminaria' || !filtroDescripcion || r.descripcion === filtroDescripcion;
      const coincideTipoLampara = filtroTipoLampara === 'todos' || r.tipo_lampara_nombre === filtroTipoLampara;
      const coincideTipoPoste = filtroTipoPoste === 'todos' || r.tipo_poste_nombre === filtroTipoPoste;

      return (
        coincideFecha &&
        coincideEstatus &&
        coincideCP &&
        coincideTipo &&
        coincideDescripcion &&
        coincideTipoLampara &&
        coincideTipoPoste
      );
    });
  };

  const generarDatos = (agrupador, esBarras = false) => {
    const conteo = {};
    filtrarReportes().forEach(r => {
      const clave = agrupador(r);
      conteo[clave] = (conteo[clave] || 0) + 1;
    });
    const labels = Object.keys(conteo);
    const data = Object.values(conteo);
    const colores = [
      '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
      '#FF9F40', '#C9CBCF', '#8DD3C7', '#FDB462', '#BEBADA',
      '#90EE90', '#FFD700', '#FF69B4', '#20B2AA', '#CD5C5C'
    ];
    return {
      labels,
      datasets: [
        {
          label: esBarras ? 'Cantidad' : 'Cantidad de reportes',
          data,
          backgroundColor: colores.slice(0, labels.length),
        }
      ]
    };
  };

  const datosPorTipo = generarDatos(r => r.tipo_lampara_nombre, true);
  const datosPorTipoPoste = generarDatos(r => r.tipo_poste_nombre, true);
  const datosPorColonia = generarDatos(r => r.colonia, true);
  const datosPorWatts = generarDatos(r => r.watts, true);
  const datosPorEstatus = generarDatos(r => r.estatus);

  const opcionesConEtiqueta = {
    plugins: {
      legend: { display: true },
      datalabels: {
        color: '#000',
        font: { weight: 'bold' },
        offset: -10,
        clip: false,
        formatter: (value, context) => {
          const tipo = context.chart.config.type;
          return tipo === 'bar'
            ? value
            : `${Math.round((value / context.chart._metasets[0].total) * 100)}%`;
        }
      }
    }
  };

  const exportarPDF = async () => {
    const canvas = await html2canvas(refGraficas.current, {
      backgroundColor: '#fff',
      scale: 2
    });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const ancho = 210;
    const alto = (canvas.height * ancho) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 0, ancho, alto);
    pdf.save('graficas-sasp.pdf');
  };

  const limpiarFiltros = () => {
    setDesde('');
    setHasta('');
    setFiltroEstatus('todos');
    setFiltroCP('');
    setTipoSeleccionado('todos');
    setFiltroDescripcion('');
    setFiltroTipoLampara('todos');
    setFiltroTipoPoste('todos');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] text-gray-800 p-6">
      {/* LOGO ARRIBA */}
      <div className="flex justify-center mb-2">
        <img src={logo} alt="Logo Energie" className="w-40 max-w-xs" />
      </div>

      <h2 className="text-2xl font-bold mb-6 text-center">📊 Gráficas Luminarias – SASP</h2>

      {/* FILTROS */}
      <div className="flex flex-col md:flex-row gap-4 justify-center mb-6 flex-wrap">
        <input
          type="date"
          value={desde}
          onChange={(e) => setDesde(e.target.value)}
          className="text-black p-2 rounded"
        />
        <input
          type="date"
          value={hasta}
          onChange={(e) => setHasta(e.target.value)}
          className="text-black p-2 rounded"
        />

        <select
          value={filtroTipoLampara}
          onChange={(e) => setFiltroTipoLampara(e.target.value)}
          className="text-black p-2 rounded"
        >
          <option value="todos">Todos los tipos de lámpara</option>
          {tiposLamparaUnicos.map((tipo, i) => (
            <option key={i} value={tipo}>{tipo}</option>
          ))}
        </select>

        <select
          value={filtroTipoPoste}
          onChange={(e) => setFiltroTipoPoste(e.target.value)}
          className="text-black p-2 rounded"
        >
          <option value="todos">Todos los tipos de poste</option>
          {tiposPosteUnicos.map((tipo, i) => (
            <option key={i} value={tipo}>{tipo}</option>
          ))}
        </select>

        {tipoSeleccionado === 'Luminaria' && (
          <select
            value={filtroDescripcion}
            onChange={(e) => setFiltroDescripcion(e.target.value)}
            className="text-black p-2 rounded"
          >
            <option value="">Todas las descripciones</option>
            {descripcionesLuminaria.map((desc, i) => (
              <option key={i} value={desc}>{desc}</option>
            ))}
          </select>
        )}

        <button
          onClick={exportarPDF}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-semibold shadow"
        >
          📄 Exportar PDF
        </button>

        <button
          onClick={limpiarFiltros}
          className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded font-semibold shadow"
        >
          🧹 Limpiar filtros
        </button>
      </div>

      {/* GRÁFICAS */}
      <div ref={refGraficas} className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-6xl mx-auto">
        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="text-black font-bold mb-2">📋 Reportes por tipo lámpara</h3>
          <div className="flex items-center justify-center min-h-[300px]">
            <Bar data={datosPorTipo} options={opcionesConEtiqueta} plugins={[ChartDataLabels]} />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="text-black font-bold mb-2">📋 Reportes por tipo poste</h3>
          <div className="flex items-center justify-center min-h-[300px]">
            <Bar data={datosPorTipoPoste} options={opcionesConEtiqueta} plugins={[ChartDataLabels]} />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="text-black font-bold mb-2">📋 Reportes por Watts</h3>
          <div className="flex items-center justify-center min-h-[300px]">
            <Bar data={datosPorWatts} options={opcionesConEtiqueta} plugins={[ChartDataLabels]} />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="text-black font-bold mb-2">📍 Reportes por colonia</h3>
          <Pie data={datosPorColonia} options={opcionesConEtiqueta} plugins={[ChartDataLabels]} />
        </div>
      </div>

      {/* BOTÓN VOLVER */}
      <div className="mt-6 flex justify-center">
        <button
          onClick={() => navigate('/reporte-luminaria')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded font-semibold shadow"
        >
          ⬅ Volver al Listado
        </button>
      </div>
    </div>
  );
}
