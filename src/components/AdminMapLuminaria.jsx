import { useEffect, useRef, useState } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import IncidentForm from "./IncidentForm";
import logo from "../assets/EColor.png";
import { useNavigate } from 'react-router-dom';



const AdminMapLuminariaView = () => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markers = useRef([]);
  const cluster = useRef(null);
  const navigate = useNavigate();

  const [selectedPosition, setSelectedPosition] = useState(null);
  const [direccionTextual, setDireccionTextual] = useState("");
  const [claveTextual, setClaveTextual] = useState(""); 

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
          const centro = {
            lat: parseFloat(primer.latitud),
            lng: parseFloat(primer.longitud),
          };
           const center = {
             lat: 19.65618,
             lng:-96.86231
            };
          map.setCenter(center);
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
            console.log("reporte",reporte)
            setClaveTextual(reporte.clave || "SIN CLAVE")
            setDireccionTextual(reporte.calle || "Dirección no disponible");
            
          });

          markers.current.push(marker);
        });

        cluster.current = new MarkerClusterer({ map, markers: markers.current });
      });
  };

  useEffect(() => {
    console.log("D0GU")
    const loader = new Loader({
      apiKey: "AIzaSyA02QzKx-mrcMt9uuqP-49x6k3IhkyD0GU",
      version: "weekly",
    });

    loader.load().then(() => {
      const map = new google.maps.Map(mapRef.current, {
        center: { lat: 19.6546, lng: -96.8732 },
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
   <div className="min-h-screen bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] p-6 text-gray-800">
         <div className="flex justify-center mb-4">
           <img
             src={logo}
             alt="Energie Consultores"
             className="w-40 mx-auto mb-4"
           />
         </div>
              <h1 className="text-2xl font-bold mb-6 text-center">
                Vista Administrativa – Mapa de Luminarias
              </h1>
               <div className="max-w-6xl mx-auto rounded-2xl shadow-xl overflow-hidden border border-white">
                 <div ref={mapRef} className="w-full h-[80vh]" />
              </div>
              {selectedPosition && (
                <div className="text-center mt-4">
                  📍 {selectedPosition.lat.toFixed(5)}, {selectedPosition.lng.toFixed(5)}
                </div>
              )}
              {direccionTextual && (
                <div className="text-center mt-2">🏠 {direccionTextual}</div>
              )}          
               
              <div className="text-center mt-6">
                <button onClick={() => navigate('/reporte-luminaria')}  
                  className="bg-white text-[#392A93] font-semibold px-5 py-3 rounded-full shadow-lg border hover:bg-gray-100 transition-all"
                >
                  📋 Regresar al Listado
                </button>
              </div>
    </div>
  );
};

export default AdminMapLuminariaView;
