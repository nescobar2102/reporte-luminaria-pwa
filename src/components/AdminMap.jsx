// 👇 Mantén el resto de tus imports igual
import { useEffect, useRef, useState } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import coloniaPorCP from "../data/coloniaPorCP";
import incidentOptions from "../data/incidentOptions";
import logo from "../assets/EColor.png";
import { useNavigate } from 'react-router-dom';

const colorPalette = [
  "#EF4444", "#F97316", "#EAB308", "#22C55E", "#3B82F6", "#8B5CF6", "#EC4899",
  "#DB2777", "#14B8A6", "#10B981", "#84CC16", "#FACC15", "#F59E0B", "#EA580C",
  "#BE123C", "#7C3AED", "#6366F1", "#0EA5E9", "#06B6D4", "#059669", "#65A30D"
];

const getRandomColor = () =>
  colorPalette[Math.floor(Math.random() * colorPalette.length)];

const colorPorTipo = {
  "Incendio": "#EF4444",
  "Bache": "#000000",
  "Luminaria": "#FACC15",
  "Basura": "#8B5CF6",
  "Fuga de agua": "#3B82F6",
  "CFE": "#6366F1",
  "Semáforo descompuesto": "#EA580C",
  "Ruido excesivo": "#14B8A6",
  "Animal en peligro": "#10B981",
  "Sospecha de delito": "#BE123C",
  "Choque vehicular": "#F97316",
  "Árbol caído": "#65A30D",
};

const AdminMapView = () => {
  const mapRef = useRef(null);
  const [conteoColonias, setConteoColonias] = useState({});
  const [incidentTypes, setIncidentTypes] = useState([]);
  const [selectedType, setSelectedType] = useState(3);
  const [selectedDescription, setSelectedDescription] = useState("");
  const [availableDescriptions, setAvailableDescriptions] = useState([]);
  const infoWindows = useRef([]);
  const markers = useRef([]);
  const mapInstance = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("https://sasp-gala.138.201.173.117.nip.io/api/incident-types")
      .then((res) => res.json())
      .then((data) => setIncidentTypes(data));
  }, []);

  useEffect(() => {
    if (selectedType) {
      const found = incidentTypes.find(
        (it) => it.id === parseInt(selectedType)
      );
      if (found && incidentOptions[found.codigo]) {
        setAvailableDescriptions(incidentOptions[found.codigo]);
      } else {
        setAvailableDescriptions([]);
      }
    } else {
      setAvailableDescriptions([]);
      setSelectedDescription("");
    }
  }, [selectedType, incidentTypes]);

  const cargarReportes = (map) => {
    fetch("https://sasp-gala.138.201.173.117.nip.io/api/reports")
      .then((res) => res.json())
      .then((reportes) => {
        const conteo = {};
        markers.current.forEach((m) => m.setMap(null));
        markers.current = [];
        infoWindows.current.forEach((iw) => iw.close());
        infoWindows.current = [];

        const filtrados = reportes.filter((r) => {
          const tipoOK =  r.tipo_id === 3;
          const descOK =
            !selectedDescription || r.descripcion === selectedDescription;
          return tipoOK && descOK;
        });

        // 👉 Bounds para agrupar puntos
        const bounds = new window.google.maps.LatLngBounds();

        filtrados.forEach((reporte) => {
          const cp =
            reporte.cp ||
            (reporte.ubicacion_textual.match(/\b\d{5}\b/) || [])[0];
          const colonia = coloniaPorCP[cp] || "Sin datos";
          conteo[colonia] = (conteo[colonia] || 0) + 1;

          const color = colorPorTipo[reporte.tipo_nombre] || "#999999";

          const marker = new window.google.maps.Marker({
            position: {
              lat: parseFloat(reporte.latitud),
              lng: parseFloat(reporte.longitud),
            },
            map: map,
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              fillColor: color,
              fillOpacity: 1,
              strokeWeight: 2,
              strokeColor: "#fff",
              scale: 8,
            },
          });

          markers.current.push(marker);

          // 👉 Agregar al bounds
          bounds.extend(marker.getPosition());

          const infowindow = new window.google.maps.InfoWindow({
            content: `
              <div style="max-width: 260px; font-family: 'Segoe UI'; color: #333;">
                <h3 style="font-size: 16px; margin-bottom: 8px; color: #b91c1c;">💡 ${reporte.tipo_nombre}</h3>
                <div><strong>👤 Reportado por:</strong> ${reporte.nombre}</div>
                <div><strong>📝 Descripción:</strong> ${reporte.descripcion}</div>
                <div><strong>📍 Dirección:</strong> ${reporte.ubicacion_textual}</div>
                <div><strong>🏘️ Colonia:</strong> ${colonia}</div>
                <div><strong>🏘️ Clave:</strong> ${reporte.clave}</div>
                <div><strong>💡 Lampara:</strong> ${reporte.tipo_lampara_nombre}</div>
                <div><strong>🔆 Poste:</strong> ${reporte.tipo_poste_nombre}</div>
                ${
                  reporte.estatus === "Pendiente"
                    ? `<div style="text-align: right; margin-top: 10px;">
                        <button onclick="window.atenderReporte(${reporte.id})" class="swal2-confirm bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded font-semibold">
                          Atender Reporte
                        </button>
                      </div>`
                    : '<div style="margin-top: 10px; color: green; font-weight: bold;">✅ Atendido</div>'
                }
              </div>
            `,
          });

          infoWindows.current.push(infowindow);
          marker.addListener("click", () => {
            infoWindows.current.forEach((iw) => iw.close());
            infowindow.open(map, marker);
          });
        });

        // 👉 Ajustar mapa
        if (filtrados.length > 0) {
          map.fitBounds(bounds);

          // 🔹 Limitar zoom máximo (para no acercar demasiado)
          const listener = window.google.maps.event.addListener(
            map,
            "bounds_changed",
            () => {
              if (map.getZoom() > 16) {
                map.setZoom(16);
              }
              window.google.maps.event.removeListener(listener);
            }
          );
        }

        setConteoColonias(conteo);
      });
  };

  useEffect(() => {
    const loader = new Loader({
      apiKey: "AIzaSyA02QzKx-mrcMt9uuqP-49x6k3IhkyD0GU",
      version: "weekly",
    });
    loader.load().then(() => {
      const map = new window.google.maps.Map(mapRef.current, {
        center: {lat: 19.65618, lng:-96.86231},
        zoom: 14,
        gestureHandling: "greedy",
      });

      mapInstance.current = map;

      // 👉 Pedir ubicación al navegador
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const userLocation = {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            };
            map.setCenter(userLocation);

            new window.google.maps.Marker({
              position: userLocation,
              map: map,
              title: "Tu ubicación",
              icon: {
                path: window.google.maps.SymbolPath.CIRCLE,
                fillColor: "#0d6efd",
                fillOpacity: 1,
                strokeWeight: 2,
                strokeColor: "#fff",
                scale: 10,
              },
            });
          },
          (err) => {
            console.warn("No se pudo obtener la ubicación:", err);
          },
          { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
        );
      }

      fetch("/benito_juarez_colonias.geojson")
        .then((res) => res.json())
        .then((data) => {
          const colorMap = new Map();
          map.data.addGeoJson(data);
          map.data.setStyle((feature) => {
            const cp = feature.getProperty("d_codigo");
            if (!colorMap.has(cp)) colorMap.set(cp, getRandomColor());
            const color = colorMap.get(cp);
            return {
              fillColor: color,
              fillOpacity: 0.15,
              strokeColor: color,
              strokeOpacity: 0.3,
              strokeWeight: 1,
              clickable: false,
            };
          });
        });

      cargarReportes(map);

      window.atenderReporte = async (id) => {
        const Swal = (await import("sweetalert2")).default;
        const resultado = await Swal.fire({
          title: "¿Atender reporte?",
          text: "Esto marcará el reporte como Atendido",
          icon: "warning",
          showCancelButton: true,
          confirmButtonText: "Aceptar",
          cancelButtonText: "Cancelar",
          customClass: {
            confirmButton:
              "swal2-confirm bg-green-600 text-white hover:bg-green-700 px-4 py-2 rounded font-semibold",
            cancelButton:
              "swal2-cancel bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded font-semibold",
          },
          buttonsStyling: false,
        });

        if (resultado.isConfirmed) {
          await fetch(`https://sasp-gala.138.201.173.117.nip.io/api/reports/${id}/resolve`, {
            method: "PATCH",
          });
          Swal.fire({
            icon: "success",
            title: "Atendido",
            text: "El reporte ha sido marcado como Atendido",
            timer: 1500,
            showConfirmButton: false,
          });
          setTimeout(() => cargarReportes(mapInstance.current), 1500);
        }
      };
    });
  }, []);

  useEffect(() => {
    if (mapInstance.current) cargarReportes(mapInstance.current);
  }, [selectedType, selectedDescription]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] p-6 text-gray-800">
      <div className="flex justify-center mb-4">
        <img
          src={logo}
          alt="Energie Consultores"
          className="w-40 mx-auto mb-4"
        />
      </div>
      <h1 className="text-2xl font-bold mb-6 text-center">
        Vista Administrativa – Mapa de Incidencias
      </h1>

      <div className="flex justify-center gap-4 mb-4">
        <select
          className="text-black px-4 py-2 rounded shadow"
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
        >
          <option value="">Selecciona Incidencia</option>
          {incidentTypes.map((tipo) => (
            <option key={tipo.id} value={tipo.id}>
              {tipo.nombre}
            </option>
          ))}
        </select>

        {availableDescriptions.length > 0 && (
          <select
            className="text-black px-4 py-2 rounded shadow"
            value={selectedDescription}
            onChange={(e) => setSelectedDescription(e.target.value)}
          >
            <option value="">Selecciona Tipo de Incidencia</option>
            {availableDescriptions.map((desc, i) => (
              <option key={i} value={desc}>
                {desc}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="max-w-6xl mx-auto rounded-2xl shadow-xl overflow-hidden border border-white">
        <div ref={mapRef} className="w-full h-[80vh]" />
      </div>

      <div className="mt-6 max-w-4xl mx-auto bg-white text-black rounded-xl shadow p-4">
        <h2 className="text-xl font-semibold mb-2">
          📊 Conteo de Incidencias por Colonia
        </h2>
        <ul className="grid grid-cols-2 gap-2 text-sm">
          {Object.entries(conteoColonias).map(([colonia, cantidad]) => (
            <li
              key={colonia}
              className="flex justify-between border-b py-1"
            >
              <span>{colonia}</span>
              <span className="font-bold text-blue-700">{cantidad}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="text-center mt-6">
        <button onClick={() => navigate('/reportes')} 
          className="bg-white text-[#392A93] font-semibold px-5 py-3 rounded-full shadow-lg border hover:bg-gray-100 transition-all"
        >
          📋 Regresar al Listado
        </button>
      </div>
    </div>
  );
};

export default AdminMapView;
