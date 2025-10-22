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

export default function ListadoLuminaria() {
  const tableRef = useRef();
  const navigate = useNavigate();
  const [filtros, setFiltros] = useState({ desde: '', hasta: '', tipo: 'todos', estatus: 'todos', calle: '' });
  const [registroSeleccionado, setRegistroSeleccionado] = useState(null);
  const [tiposPoste, setTiposPoste] = useState([]);
  const [tiposLampara, setTiposLampara] = useState([]);


  const cargarTabla = (data) => {
    const fechaActual = new Date().toISOString().split('T')[0];
    const nombreArchivo = `reportes_luminarias_${fechaActual}`;

    if ($.fn.DataTable.isDataTable(tableRef.current)) {
      $(tableRef.current).DataTable().destroy();
    }

    $(tableRef.current).DataTable({
      data,
      order: [],
      columns: [
       
        { title: 'Consecutivo', data: 'consecutivo' }, 
        { title: 'Clave', data: 'clave' },
        { title: 'Calle', data: 'calle' },
        { title: 'Colonia', data: 'colonia' },
        { title: 'Poblacion', data: 'poblacion' },
        { title: 'Tipo Poste', data: 'tipo_poste_nombre' },
        { title: 'Tipo Lampara', data: 'tipo_lampara_nombre' },
        {
          title: 'Fecha de creación',
          data: 'fecha',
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
        { title: 'Watts', data: 'watts' },         
        { title: 'Latitud', data: 'latitud' },
        { title: 'Longitud', data: 'longitud' }        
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
	  initComplete: function () {
        const table = $(tableRef.current).DataTable();
        $(tableRef.current).on('click', 'tbody td', function () {
          const rowData = table.row(this).data();
          if (rowData) {
            setRegistroSeleccionado(rowData); // Guardamos el registro actual
          }
        });
      },
      responsive: true,
      pageLength: 50,
    });
  };

  const filtrarYActualizar = async () => {
    const res = await fetch('https://sasp-gala.138.201.173.117.nip.io/api/reports-luminarias');
    let data = await res.json();

  /*  const { desde, hasta, watts, calle } = filtros;
    data = data.filter(r => {
      const fecha = new Date(r.fecha);
      const d = desde ? new Date(desde) : null;
      const h = hasta ? new Date(hasta) : null;
      const coincideFecha = (!d || fecha >= d) && (!h || fecha <= h);
      const coincideTipo = watts === 'todos' || r.watts === watts;
    
      const coincideDescripcion = calle === '' || r.calle === calle;
     return coincideFecha && coincideTipo && coincideDescripcion;
    });*/

      
    cargarTabla(data);
  };

  // ✅ Función para manejar el upload de Excel/CSV
const handleFileUpload = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  
  const formData = new FormData();
  formData.append("file", file); 

    try {
      // ✅ Enviar JSON al backend
      const res = await fetch("https://sasp-gala.138.201.173.117.nip.io/api/upload-file", {
        method: "POST", 
        body: formData,
      });

      if (!res.ok) throw new Error("Error al subir el archivo");

      const result = await res.json();
      alert(`${result.message}`);
    } catch (err) {
      console.error(err);
      alert(`❌ Hubo un error al cargar los datos ´${err}`);
    } 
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
        await fetch(`https://sasp-gala.138.201.173.117.nip.io/api/reports/${id}/resolve`, { method: 'PATCH' });
        Swal.fire({ icon: 'success', title: 'Atendido', text: 'El reporte ha sido marcado como atendido', timer: 1500, showConfirmButton: false });
        setTimeout(() => location.reload(), 1500);
      }
    };
  }, [filtros]);


  useEffect(() => {
  const cargarCatalogos = async () => {
    const [posteRes, lamparaRes] = await Promise.all([
      fetch('https://sasp-gala.138.201.173.117.nip.io/api/type_poste'),
      fetch('https://sasp-gala.138.201.173.117.nip.io/api/type_lamp')
    ]);
    const [postes, lamparas] = await Promise.all([
      posteRes.json(),
      lamparaRes.json()
    ]);
    setTiposPoste(postes);
    setTiposLampara(lamparas);
  };
  cargarCatalogos();
}, []);

  return (
    <div className="p-4 min-h-screen bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] text-gray-800">
      <div className="flex flex-col items-center mb-4 mt-2">
         <img src={logo} alt="Logo Energie" className="w-40 max-w-xs mx-auto mb-3" />
         <h2 className="text-2xl font-bold text-center text-red-600">📋 Reportes Luminarias – SASP</h2>
      </div>
 
        <div className="p-4">
        {/* 🔼 Botón Upload */}
          <div className="flex justify-between mb-4">
             <div className="flex gap-2">
              <label className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold shadow cursor-pointer">
                📂 Subir Excel/CSV
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  hidden
                />
              </label> 
           
             <button onClick={() => navigate('/admin-luminaria')} 
                 className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold shadow">🗺 Ver Mapa Luminarias</button>
             <button onClick={() => navigate('/graficas-luminaria')} 
                 className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold shadow">📊 Gráficas</button>
           </div>
             <button onClick={() => navigate('/inicio')}
                 className="bg-white text-red-700 px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 shadow">⬅ Regresar al Inicio</button>
           </div>  
        </div>
      <div className="flex flex-wrap gap-2 mb-4 justify-center">
        <input type="date" value={filtros.desde} onChange={(e) => setFiltros({ ...filtros, desde: e.target.value })} className="text-black p-2 rounded" />
        <input type="date" value={filtros.hasta} onChange={(e) => setFiltros({ ...filtros, hasta: e.target.value })} className="text-black p-2 rounded" />
      
       
        <input type="text" maxLength={5} value={filtros.calle}
           onChange={(e) => setFiltros({ ...filtros, calle: e.target.value })} placeholder="Calle" className="text-black p-2 rounded" />
        <button onClick={filtrarYActualizar} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-semibold shadow">🔍 Filtrar</button>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-lg overflow-x-auto text-black">
        <table ref={tableRef} className="display nowrap stripe hover" style={{ width: '100%' }}></table>
      </div>
	  
    {registroSeleccionado && (
  <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm flex items-center justify-center z-50">
    <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-xl">
      <h3 className="text-xl font-bold mb-4 text-red-600">✏️ Editar Registro</h3>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const res = await fetch(`https://sasp-gala.138.201.173.117.nip.io/api/reports-luminarias-edit/${registroSeleccionado.consecutivo}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(registroSeleccionado),
            });

            if (!res.ok) throw new Error('Error al actualizar');
            alert('✅ Registro actualizado');
            setRegistroSeleccionado(null);
            filtrarYActualizar();
          } catch (error) {
            console.error(error);
            alert('❌ Error al guardar los cambios');
          }
        }}
      >
        <div className="grid grid-cols-2 gap-4">
             <label>
            Clave:
            <input
              type="text"
              className="w-full border p-2 rounded"
              value={registroSeleccionado.clave || ''}
              onChange={(e) =>
                setRegistroSeleccionado({ ...registroSeleccionado, clave: e.target.value })
              }
            />
          </label>
          <label>
            Calle:
            <input
              type="text"
              className="w-full border p-2 rounded"
              value={registroSeleccionado.calle || ''}
              onChange={(e) =>
                setRegistroSeleccionado({ ...registroSeleccionado, calle: e.target.value })
              }
            />
          </label>

          <label>
            Colonia:
            <input
              type="text"
              className="w-full border p-2 rounded"
              value={registroSeleccionado.colonia || ''}
              onChange={(e) =>
                setRegistroSeleccionado({ ...registroSeleccionado, colonia: e.target.value })
              }
            />
          </label>

           <label>
            Población:
            <input
              type="text"
              className="w-full border p-2 rounded"
              value={registroSeleccionado.poblacion || ''}
              onChange={(e) =>
                setRegistroSeleccionado({ ...registroSeleccionado, poblacion: e.target.value })
              }
            />
          </label>

          <label>
            Watts:
            <input
              type="number"
              className="w-full border p-2 rounded"
              value={registroSeleccionado.watts || ''}
              onChange={(e) =>
                setRegistroSeleccionado({ ...registroSeleccionado, watts: e.target.value })
              }
            />
          </label>

          {/* 🔽 Nuevo select Tipo Poste */}
          <label>
            Tipo Poste:
            <select
              className="w-full border p-2 rounded"
              value={registroSeleccionado.tipo_poste || ''}
              onChange={(e) =>
                setRegistroSeleccionado({ ...registroSeleccionado, tipo_poste: e.target.value })
              }
            >
              <option value="">Seleccione un tipo</option>
              {tiposPoste.map((tp) => (
                <option key={tp.codigo} value={tp.codigo}>
                  {tp.nombre}
                </option>
              ))}
            </select>
          </label>

          {/* 🔽 Nuevo select Tipo Lámpara */}
          <label>
            Tipo Lámpara:
            <select
              className="w-full border p-2 rounded"
              value={registroSeleccionado.tipo_lampara || ''}
              onChange={(e) =>
                setRegistroSeleccionado({ ...registroSeleccionado, tipo_lampara: e.target.value })
              }
            >
              <option value="">Seleccione un tipo</option>
              {tiposLampara.map((tl) => (
                <option key={tl.codigo} value={tl.codigo}>
                  {tl.nombre}
                </option>
              ))}
            </select>
          </label>
          <label>
            Latitud:
            <input
              type="text"
              className="w-full border p-2 rounded"
              value={registroSeleccionado.latitud || ''}
              onChange={(e) =>
                setRegistroSeleccionado({ ...registroSeleccionado, latitud: e.target.value })
              }
            />
          </label>
          <label>
            Longitud:
            <input
              type="text"
              className="w-full border p-2 rounded"
              value={registroSeleccionado.longitud || ''}
              onChange={(e) =>
                setRegistroSeleccionado({ ...registroSeleccionado, longitud: e.target.value })
              }
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-4">
          <button
            type="button"
            onClick={() => setRegistroSeleccionado(null)}
            className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Guardar Cambios
          </button>
        </div>
      </form>
    </div>
  </div>
)}
    </div>
	
  );
}
