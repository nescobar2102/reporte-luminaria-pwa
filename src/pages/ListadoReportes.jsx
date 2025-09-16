import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import $ from 'jquery';

import 'datatables.net-dt/css/dataTables.dataTables.css';
import 'datatables.net-buttons-dt/css/buttons.dataTables.css';
import '../styles/datatables-custom.css';

import 'datatables.net';
import 'datatables.net-buttons';
import 'datatables.net-buttons/js/buttons.html5.js';
import 'datatables.net-buttons/js/buttons.print.js';

import jszip from 'jszip';
import incidentOptions from '../data/incidentOptions';
import logo from '../assets/EColor.png';

import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';

import * as XLSX from "xlsx";

pdfFonts.vfs;
window.pdfMake = pdfMake; // 👈 Hacerlo global para que DataTables pueda usarlo
 
window.JSZip = jszip;


const codigoDelTipo = (nombre) => {
  const mapa = {
    'Incendio': 'IN',
    'Bache': 'BC',
    'Luminaria': 'LM',
    'Basura': 'BA',
    'Fuga de agua': 'FA',
    'CFE': 'CE',
    'Semáforo descompuesto': 'SD',
    'Ruido excesivo': 'RE',
    'Animal en peligro': 'AN',
    'Sospecha de delito': 'DE',
    'Choque vehicular': 'CV',
    'Árbol caído': 'AC',
  };
  return mapa[nombre] || '';
};

export default function ListadoReportes() {
  const tableRef = useRef();
  const navigate = useNavigate();
  const [filtros, setFiltros] = useState({ desde: '', hasta: '', tipo: 'todos', estatus: 'todos', cp: '', descripcion: '' });

  const cargarTabla = (data) => {
    const fechaActual = new Date().toISOString().split('T')[0];
    const nombreArchivo = `reportes_ciudadanos_${fechaActual}`;

    if ($.fn.DataTable.isDataTable(tableRef.current)) {
      $(tableRef.current).DataTable().destroy();
    }

    $(tableRef.current).DataTable({
      data,
      order: [],
      columns: [
        {
          title: 'Estatus',
          data: 'estatus',
          render: function (data, type, row) {
            if (data === 'Finalizado') {
              return `<span class="bg-green-200 text-green-700 px-2 py-1 rounded text-xs font-semibold">Atendido</span>`;
            } else {
              return `
                <button onclick="finalizarReporte(${row.id})"
                  class="bg-yellow-400 hover:bg-yellow-500 text-white text-xs px-2 py-1 rounded font-semibold">
                  Pendiente
                </button>
              `;
            }
          },
        },
        { title: 'Folio', data: 'folio' },
        { title: 'Tipo', data: 'tipo_nombre' },
        { title: 'Descripción', data: 'descripcion' },
        { title: 'Nombre', data: 'nombre' },
        { title: 'Email', data: 'email' },
        { title: 'Teléfono', data: 'celular' },
        {
          title: 'Fecha de creación',
          data: 'created_at',
          render: function (data) {
            const date = new Date(data);
            const options = {
              timeZone: 'America/Mexico_City',
              day: '2-digit', month: '2-digit', year: 'numeric',
              hour: '2-digit', minute: '2-digit'
            };
            return new Intl.DateTimeFormat('es-MX', options).format(date);
          },
        },
        {
          title: 'Fecha de atención',
          data: 'fecha_finalizado',
          render: function (data, type, row) {
            if (row.estatus === 'Finalizado' && data) {
              const date = new Date(data);
              const options = {
                timeZone: 'America/Mexico_City',
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
              };
              return new Intl.DateTimeFormat('es-MX', options).format(date);
            }
            return 'En proceso';
          },
        },
        { title: 'Ubicación', data: 'ubicacion_textual' },
        { title: 'Latitud', data: 'latitud' },
        { title: 'Longitud', data: 'longitud' },
      ],
      dom: "<'flex justify-between items-center mb-4'lfB>" + "<'table-responsive't>" + "<'flex justify-between items-center mt-4'ip>",
      buttons: [
        { extend: 'copyHtml5', title: nombreArchivo },
        { extend: 'excelHtml5', title: nombreArchivo },
        { extend: 'csvHtml5', title: nombreArchivo },
        {
          extend: 'pdfHtml5',
          title: nombreArchivo,
          orientation: 'landscape',
          pageSize: 'A3',
          customize: function (doc) {
            doc.defaultStyle.fontSize = 9;
            doc.styles.tableHeader.fontSize = 10;
            doc.styles.title.fontSize = 14;
          }
        },
        { extend: 'print', title: nombreArchivo },
      ],
      language: {
        search: 'Buscar:',
        lengthMenu: 'Mostrar _MENU_ registros por página',
        info: 'Mostrando página _PAGE_ de _PAGES_',
        infoEmpty: 'No hay registros disponibles',
        infoFiltered: '(filtrado de _MAX_ registros totales)',
        zeroRecords: 'No se encontraron registros',
        paginate: {
          first: 'Primero',
          last: 'Último',
          next: 'Siguiente',
          previous: 'Anterior',
        },
      },
      responsive: true,
      pageLength: 50,
    });
  };

  const filtrarYActualizar = async () => {
    const res = await fetch('https://138.201.173.117.nip.io/api/reports');
    let data = await res.json();

    const { desde, hasta, tipo, estatus, cp, descripcion } = filtros;
    data = data.filter(r => {
      const fecha = new Date(r.created_at);
      const d = desde ? new Date(desde) : null;
      const h = hasta ? new Date(hasta) : null;
      const coincideFecha = (!d || fecha >= d) && (!h || fecha <= h);
      const coincideTipo = tipo === 'todos' || r.tipo_nombre === tipo;
      const coincideEstatus = estatus === 'todos' || r.estatus === estatus;
      const coincideCP = /^\d{5}$/.test(cp) ? r.ubicacion_textual.includes(cp) : true;
      const coincideDescripcion = descripcion === '' || r.descripcion === descripcion;
      return coincideFecha && coincideTipo && coincideEstatus && coincideCP && coincideDescripcion;
    });

    data.sort((a, b) => {
      if (a.estatus !== b.estatus) return a.estatus === 'Pendiente' ? -1 : 1;
      return new Date(b.created_at) - new Date(a.created_at);
    });

    cargarTabla(data);
  };
 
  
  useEffect(() => {
    filtrarYActualizar();

    window.finalizarReporte = async (id) => {
      const Swal = (await import('sweetalert2')).default;
      const resultado = await Swal.fire({
        title: '¿Atender este reporte?',
        text: 'Esta acción lo marcará como atendido',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Aceptar',
        cancelButtonText: 'Cancelar',
        customClass: {
            confirmButton: 'swal2-confirm mx-2 bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded font-semibold',
            cancelButton: 'swal2-cancel mx-2 bg-gray-500 text-white hover:bg-gray-600 px-4 py-2 rounded font-semibold',
        },
        buttonsStyling: false,
      });

      if (resultado.isConfirmed) {
        await fetch(`https://138.201.173.117.nip.io/api/reports/${id}/resolve`, { method: 'PATCH' });
        Swal.fire({ icon: 'success', title: 'Atendido', text: 'El reporte ha sido marcado como atendido', timer: 1500, showConfirmButton: false });
        setTimeout(() => location.reload(), 1500);
      }
    };
  }, [filtros]);

  return (
    <div className="p-4 min-h-screen bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] text-gray-800">
      <div className="flex flex-col items-center mb-4 mt-2">
<img src={logo} alt="Logo Energie" className="w-40 max-w-xs mx-auto mb-3" />
        <h2 className="text-2xl font-bold text-center text-red-600">📋 Reportes Registrados – SASP</h2>
      </div>

      <div className="flex justify-between mb-4">
        <div className="flex gap-2">
           
          <button onClick={() => navigate('/admin')} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold shadow">🗺 Ver Mapa Administrativo</button>
          <button onClick={() => navigate('/graficas')} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold shadow">📊 Gráficas</button>
        </div>
        <button onClick={() => navigate('/luminaria')} className="bg-white text-red-700 px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 shadow">⬅ Regresar al Inicio</button>
      </div>
      
      <div className="flex flex-wrap gap-2 mb-4 justify-center">
        <input type="date" value={filtros.desde} onChange={(e) => setFiltros({ ...filtros, desde: e.target.value })} className="text-black p-2 rounded" />
        <input type="date" value={filtros.hasta} onChange={(e) => setFiltros({ ...filtros, hasta: e.target.value })} className="text-black p-2 rounded" />
        <select value={filtros.estatus} onChange={(e) => setFiltros({ ...filtros, estatus: e.target.value })} className="text-black p-2 rounded">
          <option value="todos">Estatus</option>
          <option value="Finalizado">Atendidos</option>
          <option value="Pendiente">Pendientes</option>
        </select>
        <select value={filtros.tipo} onChange={(e) => setFiltros({ ...filtros, tipo: e.target.value, descripcion: '' })} className="text-black p-2 rounded">
          <option value="todos">Tipos de Incidente</option>
          <option value="Animal en peligro">Animal en peligro</option>
          <option value="Fuga de agua">Fuga de agua</option>
          <option value="Sospecha de delito">Sospecha de delito</option>
          <option value="Luminaria">Luminaria</option>
          <option value="Incendio">Incendio</option>
          <option value="Bache">Bache</option>
          <option value="Árbol caído">Árbol caído</option>
        </select>
        {filtros.tipo !== 'todos' && (
          <select value={filtros.descripcion} onChange={(e) => setFiltros({ ...filtros, descripcion: e.target.value })} className="text-black p-2 rounded">
            <option value="">Descripción</option>
            {incidentOptions[codigoDelTipo(filtros.tipo)]?.map((desc, i) => (
              <option key={i} value={desc}>{desc}</option>
            ))}
          </select>
        )}
        <input type="text" maxLength={5} value={filtros.cp} onChange={(e) => setFiltros({ ...filtros, cp: e.target.value })} placeholder="CP válido" className="text-black p-2 rounded" />
        <button onClick={filtrarYActualizar} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-semibold shadow">🔍 Filtrar</button>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-lg overflow-x-auto text-black">
        <table ref={tableRef} className="display nowrap stripe hover" style={{ width: '100%' }}></table>
      </div>
    </div>
  );
}
