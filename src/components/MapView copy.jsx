import { useEffect, useRef, useState } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import Swal from "sweetalert2"; 
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import IncidentForm from "./IncidentForm"; // 👈 importar el formulario

const MapView = ({ onReporteFinalizado }) => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markers = useRef([]);
  const cluster = useRef(null);

  const [selectedPosition, setSelectedPosition] = useState(null);
  const [direccionTextual, setDireccionTextual] = useState("");
  const [showForm, setShowForm] = useState(false); // 👈 controlar modal
  const [selected, setSelected] = useState(null); // 👈 tipo o data asociada al reporte

  const abrirFormulario = (lat, lng, reporte = null) => {
    setSelectedPosition({ lat, lng });
    setSelected(reporte ? reporte.tipo_nombre || "Reporte" : "Ubicación manual");

    // obtener dirección
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status === "OK" && results?.[0]) {
        setDireccionTextual(results[0].formatted_address);
      } else {
        setDireccionTextual("Dirección no encontrada");
      }
      setShowForm(true); // 👈 abrir modal
    });
  };

  const handleMapClickConConfirmacion = async (e, map) => {
    if (!e.latLng) return;
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
 
    const confirmacion = await Swal.fire({
      title: "¿Estás seguro de que aquí es la ubicación del reporte?",
      text: "Esta acción confirmará la ubicación del reporte.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sí, estoy seguro",
      cancelButtonText: "Cancelar",
    });

    if (!confirmacion.isConfirmed) return;

    if (window.nuevoMarker) {
      window.nuevoMarker.setMap(null);
    }

    new google.maps.Marker({
      position: { lat, lng },
      map,
      title: "Ubicación del incidente",
      icon: {
        url: "https://cdn-icons-png.flaticon.com/512/2014/2014825.png",
        scaledSize: new google.maps.Size(32, 32),
      },
    });

    abrirFormulario(lat, lng); // 👈 abrir modal al confirmar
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
          map.setCenter({ lat: parseFloat(primer.latitud), lng: parseFloat(primer.longitud) });
          map.setZoom(14);
        }

        reportes.forEach((reporte) => {
          const marker = new google.maps.Marker({
            position: {
              lat: parseFloat(reporte.latitud),
              lng: parseFloat(reporte.longitud),
            },
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: "#f3e225ff",
              fillOpacity: 1,
              strokeWeight: 2,
              strokeColor: "#fff",
              scale: 8,
            },
          });

          // 👇 abrir modal al hacer click en el marcador
          marker.addListener("click", () => {
            abrirFormulario(parseFloat(reporte.latitud), parseFloat(reporte.longitud), reporte);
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

      {/* Formulario de incidente */}
      {showForm && (
        <IncidentForm
          type={selected}
          latlng={selectedPosition}
          direccion={direccionTextual}
          onClose={() => {
            setSelected(null);
            setShowForm(false);
            if (onReporteFinalizado) onReporteFinalizado();
          }}
        />
      )}
    </div>
  );
};

export default MapView;
