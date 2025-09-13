import { useEffect, useRef, useState } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import ReportButtonAndForm from "./ReportButtonAndForm";
import Swal from "sweetalert2";
import logo from "../assets/EColor.png";

const colorPalette = [
  "#EF4444", "#F97316", "#EAB308", "#22C55E", "#3B82F6", "#8B5CF6", "#EC4899",
  "#DB2777", "#14B8A6", "#10B981", "#84CC16", "#FACC15", "#F59E0B", "#EA580C",
  "#BE123C", "#7C3AED", "#6366F1", "#0EA5E9", "#06B6D4", "#059669", "#65A30D"
];

const getRandomColor = () => colorPalette[Math.floor(Math.random() * colorPalette.length)];

const MapView = () => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const boundsRef = useRef(null);
  const [selectedPosition, setSelectedPosition] = useState(null);
  const [direccionTextual, setDireccionTextual] = useState("");
  const [showModal, setShowModal] = useState(true);
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [autoOpenForm, setAutoOpenForm] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  const handleMapClickConConfirmacion = async (e, map) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();

    const confirmacion = await Swal.fire({
      title: '¿Estás seguro de que aquí es la ubicación del reporte?',
      text: 'Esta acción confirmará la ubicación del reporte.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, estoy seguro',
      cancelButtonText: 'Cancelar',
      customClass: {
        confirmButton: 'swal2-confirm bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded font-semibold',
        cancelButton: 'swal2-cancel bg-gray-500 text-white hover:bg-gray-600 px-4 py-2 rounded font-semibold',
      },
      buttonsStyling: false,
    });

    if (!confirmacion.isConfirmed) return;

    if (window.nuevoMarker) {
      window.nuevoMarker.setMap(null);
    }

    const marker = new window.google.maps.Marker({
      position: { lat, lng },
      map,
      title: "Ubicación del incidente",
      icon: {
        url: "https://cdn-icons-png.flaticon.com/512/2014/2014825.png",
        scaledSize: new window.google.maps.Size(32, 32),
      },
    });

    window.nuevoMarker = marker;
    setSelectedPosition({ lat, lng });
    setAutoOpenForm(true);

    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status === "OK" && results[0]) {
        setDireccionTextual(results[0].formatted_address);
      } else {
        setDireccionTextual("Dirección no encontrada");
      }
    });
  };

  useEffect(() => {
    const loader = new Loader({ apiKey: "AIzaSyBrpLfzEtYYvcPfQvCaTLL95A5i3e8yZ-U", version: "weekly" });

    loader.load().then(() => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const pos = { lat: position.coords.latitude, lng: position.coords.longitude };

            const bounds = new window.google.maps.LatLngBounds(
              { lat: pos.lat - 0.05, lng: pos.lng - 0.05 },
              { lat: pos.lat + 0.05, lng: pos.lng + 0.05 }
            );
            boundsRef.current = bounds;

            const map = new window.google.maps.Map(mapRef.current, {
              center: pos,
              zoom: 16,
              gestureHandling: 'greedy',
              restriction: {
                latLngBounds: bounds,
                strictBounds: true,
              },
            });

            mapInstance.current = map;
            setMapLoaded(true);

            // Reforzar los límites cada vez que el mapa se mueve
            map.addListener("idle", () => {
              const center = map.getCenter();
              if (!bounds.contains(center)) {
                map.panTo(bounds.getCenter());
              }
            });

            fetch("/benito_juarez_colonias.geojson")
              .then((res) => res.json())
              .then((data) => {
                const colorMap = new Map();
                map.data.addGeoJson(data);
                map.data.setStyle((feature) => {
                  const cp = feature.getProperty("d_codigo");
                  if (!colorMap.has(cp)) {
                    colorMap.set(cp, getRandomColor());
                  }
                  const color = colorMap.get(cp);
                  return {
                    fillColor: color,
                    fillOpacity: 0.45,
                    strokeColor: color,
                    strokeWeight: 1,
                    clickable: false,
                  };
                });
                map.data.addListener("mouseover", (e) => {
                  map.data.overrideStyle(e.feature, {
                    strokeWeight: 3,
                    strokeColor: "#ffffff",
                    fillOpacity: 0.7,
                  });
                });
                map.data.addListener("mouseout", (e) => {
                  map.data.revertStyle(e.feature);
                });
              });

            const autoMarker = new window.google.maps.Marker({
              position: pos,
              map,
              title: "Tu ubicación actual",
              icon: {
                url: "https://cdn-icons-png.flaticon.com/512/447/447031.png",
                scaledSize: new window.google.maps.Size(32, 32),
              },
            });

            const ajustarTamañoIcono = () => {
              const zoom = map.getZoom();
              const tamaño = Math.max(20, zoom * 2);
              autoMarker.setIcon({
                url: "https://cdn-icons-png.flaticon.com/512/447/447031.png",
                scaledSize: new window.google.maps.Size(tamaño, tamaño),
              });
            };

            map.addListener("zoom_changed", ajustarTamañoIcono);
            ajustarTamañoIcono();

            const info = new window.google.maps.InfoWindow({
              content: `<div style="font-size:13px;font-weight:bold;color:#fff;background-color:#b91c1c;padding:4px 10px;border-radius:6px;text-align:center;white-space:nowrap;">📍 Tu ubicación actual!</div>`
            });
            info.open(map, autoMarker);

            setSelectedPosition(pos);

            const geocoder = new window.google.maps.Geocoder();
            geocoder.geocode({ location: pos }, (results, status) => {
              if (status === "OK" && results[0]) {
                setDireccionTextual(results[0].formatted_address);
              } else {
                setDireccionTextual("Dirección no encontrada");
              }
            });

            map.addListener("click", (e) => {
              handleMapClickConConfirmacion(e, map);
            });
          },
          () => {
            console.warn("No se pudo obtener la ubicación del usuario.");
          }
        );
      }
    });
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] p-6 text-gray-800 relative" onMouseMove={(e) => {
      if (mapRef.current && mapRef.current.contains(e.target)) {
        setShowTooltip(true);
        setTooltipPos({ x: e.clientX + 10, y: e.clientY + 10 });
      } else {
        setShowTooltip(false);
      }
    }}>
      <img src={logo} alt="Energie Consultores" className="w-40 mx-auto mb-4" />
      <h1 className="text-2xl font-bold mb-2 text-center">Dar de Alta Incidencia</h1>
      <p className="text-center mb-4 text-pink-600">📍 Da clic en el mapa para marcar la ubicación del incidente.</p>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white text-black p-6 rounded-xl shadow-lg max-w-sm text-center">
            <h2 className="text-lg font-bold mb-2">🗺️ ¿Cómo registrar?</h2>
            <p>Haz clic en el mapa para marcar el lugar del incidente.</p>
            <button className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition" onClick={() => setShowModal(false)}>Entendido</button>
          </div>
        </div>
      )}

      {showTooltip && (<div style={{ position: "fixed", top: tooltipPos.y, left: tooltipPos.x, backgroundColor: "#1e293b", color: "white", padding: "5px 10px", borderRadius: "6px", fontSize: "13px", zIndex: 50, pointerEvents: "none", whiteSpace: "nowrap" }}>👉 Da clic aquí para marcar</div>)}

      <div className="max-w-6xl mx-auto rounded-2xl shadow-xl overflow-hidden border border-gray-300 relative">
        {!mapLoaded && <div className="w-full h-[80vh] flex items-center justify-center text-gray-500">Cargando mapa...</div>}
        <div ref={mapRef} className="w-full h-[80vh]" />
      </div>

      {selectedPosition && (<div className="text-center mt-4">📍 Punto seleccionado: {selectedPosition.lat.toFixed(5)}, {selectedPosition.lng.toFixed(5)}</div>)}
      {direccionTextual && (<div className="text-center mt-2">🏠 Dirección: {direccionTextual}</div>)}

      <button onClick={() => (window.location.href = "/")} className="fixed bottom-28 right-8 z-40 bg-white text-[#0f172a] font-semibold px-5 py-3 rounded-full shadow-lg border hover:bg-gray-100 transition-all flex items-center gap-2">🏠 <span>Inicio</span></button>

      <ReportButtonAndForm selectedPosition={selectedPosition} direccionTextual={direccionTextual} autoOpen={autoOpenForm} onReporteFinalizado={() => {
        setSelectedPosition(null);
        setDireccionTextual("");
        setAutoOpenForm(false);
      }} />
    </div>
  );
};

export default MapView;
