import { useEffect, useRef, useState } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import IncidentForm from "./IncidentForm";

const MapView = () => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markers = useRef([]);
  const cluster = useRef(null);

  const [selectedPosition, setSelectedPosition] = useState(null);
  const [direccionTextual, setDireccionTextual] = useState("");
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
        setDireccionTextual(results[0].formatted_address);
        setShowForm(true); // abrir modal al dar click en el mapa
      } else {
        setDireccionTextual("Dirección no encontrada");
      }
    });
  };

  const cargarReportes = (map) => {
    fetch("http://localhost:3001/api/reports-luminarias")
      .then((res) => res.json())
      .then((reportes) => {
        markers.current.forEach((m) => m.setMap(null));
        markers.current = [];
        if (cluster.current) cluster.current.clearMarkers();

        if (reportes.length > 0) {
          const primer = reportes[0];
          const centro = {
            lat: parseFloat(primer.latitud),
            lng: parseFloat(primer.longitud),
          };
          map.setCenter(centro);
          map.setZoom(14);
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
            setDireccionTextual(reporte.calle || "Dirección no disponible");
            setShowForm(true);
          });

          markers.current.push(marker);
        });

        cluster.current = new MarkerClusterer({ map, markers: markers.current });
      });
  };

  useEffect(() => {
    const loader = new Loader({
      apiKey: "AIzaSyBrpLfzEtYYvcPfQvCaTLL95A5i3e8yZ-U",
      version: "weekly",
    });

    loader.load().then(() => {
      const map = new google.maps.Map(mapRef.current, {
        center: { lat: 19.4326, lng: -99.1332 },
        zoom: 12,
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

      {/* Modal del formulario */}
      {showForm && (
        <IncidentForm
          latlng={selectedPosition}
          direccion={direccionTextual}
          onClose={() => {
            setShowForm(false);
          }}
        />
      )}
    </div>
  );
};

export default MapView;
