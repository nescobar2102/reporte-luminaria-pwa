import { useEffect, useRef, useState } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import IncidentForm from "./IncidentForm";
import { useNavigate } from 'react-router-dom';

const MapView = () => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markers = useRef([]);
  const cluster = useRef(null);
  const navigate = useNavigate();

  const [selectedPosition, setSelectedPosition] = useState(null);
  const [direccionTextual, setDireccionTextual] = useState("");
  const [claveTextual, setClaveTextual] = useState("");
  const [tipo_poste, setPoste] = useState("");
  const [tipo_lumi, setLumi] = useState("");
  const [watts, setWatts] = useState("");
  const [showForm, setShowForm] = useState(false);

  const handleMapClickConConfirmacion = async (e, map) => {
    if (!e.latLng) return;
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();

    if (window.nuevoMarker) {
      window.nuevoMarker.setMap(null);
    }

    const marker = new google.maps.Marker({
      position: { lat, lng },
      map,
      title: "Ubicación del incidente",
      icon: {
        url: "https://cdn-icons-png.flaticon.com/512/2014/2014825.png",
        scaledSize: new google.maps.Size(32, 32),
      },
    });

    window.nuevoMarker = marker;
    setSelectedPosition({ lat, lng });

    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status === "OK" && results?.[0]) {
        console.log("results[0]",results[0])
        setDireccionTextual(results[0].formatted_address);
        setShowForm(true); // abrir modal al dar click en el mapa
      } else {
        setDireccionTextual("Dirección no encontrada");
      }
    });
  };

  const cargarReportes = (map) => {
    fetch("https://sasp-gala.138.201.173.117.nip.io/api/reports-luminarias")
      .then((res) => res.json())
      .then((reportes) => {
        markers.current.forEach((m) => m.setMap(null));
        markers.current = [];
        if (cluster.current) cluster.current.clearMarkers();

        if (reportes.length > 0) {
          const primer = reportes[0];
          const center = {
             lat: 19.65618,
             lng:-96.86231
            };
          const centro = {
            lat: parseFloat(19.65392),
            lng: parseFloat(-96.87172),
          };
 
          map.setCenter(centro);
          map.setZoom(16);
 
        }

        reportes.forEach((reporte) => {
          const color = "#f3e225ff";

          const marker = new google.maps.Marker({
            position: {
              lat: parseFloat(reporte.latitud),
              lng: parseFloat(reporte.longitud),
            },
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: color,
              fillOpacity: 1,
              strokeWeight: 2,
              strokeColor: "#fff",
              scale: 8,
            },
          });

          // 👉 abrir modal al dar click en marcador
          marker.addListener("click", () => {
            setSelectedPosition({
              lat: parseFloat(reporte.latitud),
              lng: parseFloat(reporte.longitud),
            });
            console.log("reporte",reporte)
            setClaveTextual(reporte.clave || "SIN CLAVE")
            setLumi(reporte.tipo_lampara_nombre || "")
            setPoste(reporte.tipo_poste_nombre || "")
            setWatts(reporte.watts || "")
            setDireccionTextual(reporte.calle || "Dirección no disponible");
            setShowForm(true);
          });

          markers.current.push(marker);
        });

        cluster.current = new MarkerClusterer({ map, markers: markers.current });
      });
  };

  useEffect(() => {
    console.log("49x6k3IhkyD0GU")
    const loader = new Loader({
      apiKey: "AIzaSyA02QzKx-mrcMt9uuqP-49x6k3IhkyD0GU",
      version: "weekly",
    });
 
    loader.load().then(() => {
      const map = new google.maps.Map(mapRef.current, {
        center: {lat: 19.65618, lng:-96.86231},
        zoom: 14,
      });
  
      mapInstance.current = map;
      cargarReportes(map);

      map.addListener("click", (e) => {
        handleMapClickConConfirmacion(e, map);
      });
    });
  }, []);

  return (
    <div className="min-h-screen">
      <div ref={mapRef} className="w-full h-[80vh]" />
      {selectedPosition && (
        <div className="text-center mt-4">
          📍 {selectedPosition.lat.toFixed(5)}, {selectedPosition.lng.toFixed(5)}
        </div>
      )}
      {direccionTextual && (
        <div className="text-center mt-2">🏠 {direccionTextual}</div>
      )}

     <button onClick={() => navigate('/inicio')} className="fixed bottom-28 right-8 z-40 bg-white text-[#0f172a] font-semibold px-5 py-3 rounded-full shadow-lg border hover:bg-gray-100 transition-all flex items-center gap-2">🏠 <span>Inicio</span></button>
      {/* Modal del formulario */}
      {showForm && (
        <IncidentForm
          latlng={selectedPosition}
          direccion={direccionTextual}
          onClose={() => {
            setShowForm(false);
          }}
          clave={claveTextual}
          tipo_poste={tipo_poste}
          tipo_lumi={tipo_lumi}
          watts={watts}
        />
      )}
    </div>
  );
};

export default MapView;
