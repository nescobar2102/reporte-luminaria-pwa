import { useEffect, useRef, useState } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import logo from "../assets/EColor.png";
import { useNavigate } from "react-router-dom";

const AdminMapLuminariaView = () => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markers = useRef([]);
  const cluster = useRef(null);
  const navigate = useNavigate();

  const [selectedPosition, setSelectedPosition] = useState(null);
  const [direccionTextual, setDireccionTextual] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tiposPoste, setTiposPoste] = useState([]);
  const [tiposLampara, setTiposLampara] = useState([]);

  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [reporteSeleccionado, setReporteSeleccionado] = useState(null);


  const [nuevoRegistro, setNuevoRegistro] = useState({
    clave: "",
    calle: "",
    colonia: "",
    poblacion: "",
    tipo_poste: "",
    tipo_lampara: "",
    watts: "",
    latitud: "",
    longitud: "", 
  });

  // ✅ Cargar catálogos (poste y lámpara)
  const cargarCatalogos = async () => {
    try {
      const [posteRes, lamparaRes] = await Promise.all([
        fetch("https://sasp-gala.138.201.173.117.nip.io/api/type_poste"),
        fetch("https://sasp-gala.138.201.173.117.nip.io/api/type_lamp"),
      ]);
      const [postes, lamparas] = await Promise.all([
        posteRes.json(),
        lamparaRes.json(),
      ]);
      setTiposPoste(postes);
      setTiposLampara(lamparas);
    } catch (error) {
      console.error("Error cargando catálogos:", error);
    }
  };

  // ✅ Cargar reportes existentes
  const cargarReportes = (map) => {
    fetch("https://sasp-gala.138.201.173.117.nip.io/api/reports-luminarias")
      .then((res) => res.json())
      .then((reportes) => {
        markers.current.forEach((m) => m.setMap(null));
        markers.current = [];
        if (cluster.current) cluster.current.clearMarkers();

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
           marker.addListener("click", () => {
          setReporteSeleccionado(reporte);   // Guarda el reporte clickeado
          setIsInfoModalOpen(true);          // Abre el modal informativo
        });
          markers.current.push(marker);
        });

        cluster.current = new MarkerClusterer({ map, markers: markers.current });
      });
  };

  // ✅ Click en el mapa: crear nueva luminaria
  const handleMapClick = async (e, map) => {
    if (!e.latLng) return;

    const lat = e.latLng.lat();
    const lng = e.latLng.lng();

    if (window.nuevoMarker) {
      window.nuevoMarker.setMap(null);
    }

    const marker = new google.maps.Marker({
      position: { lat, lng },
      map,
      title: "Nueva Luminaria",
      icon: {
        url: "https://cdn-icons-png.flaticon.com/512/2014/2014825.png",
        scaledSize: new google.maps.Size(32, 32),
      },
    });

    window.nuevoMarker = marker;

    const geocoder = new google.maps.Geocoder();
     geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status === "OK" && results?.[0]) {
        const addressComponents = results[0].address_components;

        // Buscar los valores específicos en los componentes
        const calle =
          addressComponents.find(c => c.types.includes("route"))?.long_name ||
          "Calle no encontrada";

        const colonia =
          addressComponents.find(c => c.types.includes("sublocality") || c.types.includes("neighborhood"))?.long_name ||
          "Colonia no encontrada";

        const poblacion =
          addressComponents.find(c => c.types.includes("locality"))?.long_name ||
          addressComponents.find(c => c.types.includes("administrative_area_level_2"))?.long_name ||
          "Población no encontrada";

        setNuevoRegistro({
          clave: "",
          calle,
          colonia,
          poblacion,
          tipo_poste: "",
          tipo_lampara: "",
          watts: "",
          latitud: lat.toFixed(6),
          longitud: lng.toFixed(6),
        });
      } else {
        // Si hay error o no se encuentra dirección
        setNuevoRegistro({
          clave: "",
          calle: "Dirección no encontrada",
          colonia: "",
          poblacion: "",
          tipo_poste: "",
          tipo_lampara: "",
          watts: "",
          latitud: lat.toFixed(6),
          longitud: lng.toFixed(6),
        });
      }
      setIsModalOpen(true);
    });
  };

  useEffect(() => {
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
      cargarCatalogos();

      map.addListener("click", (e) => handleMapClick(e, map));
    });
  }, []);

  // ✅ Guardar nueva luminaria
  const guardarNuevoRegistro = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("https://sasp-gala.138.201.173.117.nip.io/api/reports-luminarias-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevoRegistro),
      });

      if (!res.ok) throw new Error("Error al guardar");
      alert("✅ Luminaria registrada correctamente");
      setIsModalOpen(false);
      cargarReportes(mapInstance.current);
    } catch (err) {
      console.error(err);
      alert("❌ Error al guardar el registro");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] p-6 text-gray-800">
      <div className="flex justify-center mb-4">
        <img src={logo} alt="Energie" className="w-40 mx-auto mb-4" />
      </div>
      <h1 className="text-2xl font-bold mb-6 text-center">
        📍 Mapa Administrativo – Luminarias
      </h1>

      <div className="max-w-6xl mx-auto rounded-2xl shadow-xl overflow-hidden border border-white">
        <div ref={mapRef} className="w-full h-[80vh]" />
      </div>

      <div className="text-center mt-6">
        <button
          onClick={() => navigate("/reporte-luminaria")}
          className="bg-white text-[#392A93] font-semibold px-5 py-3 rounded-full shadow-lg border hover:bg-gray-100 transition-all"
        >
          📋 Regresar al Listado
        </button>
      </div>

      {/* 🧩 Modal de creación */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-xl">
            <h3 className="text-xl font-bold mb-4 text-red-600">
              ➕ Nueva Luminaria
            </h3>

            <form onSubmit={guardarNuevoRegistro}>
              <div className="grid grid-cols-2 gap-4">
                <label>
                  Clave:
                  <input
                    type="text"
                    className="w-full border p-2 rounded"
                    value={nuevoRegistro.clave}
                    onChange={(e) =>
                      setNuevoRegistro({ ...nuevoRegistro, clave: e.target.value })
                    }
                  />
                </label>

                <label>
                  Calle:
                  <input
                    type="text"
                    className="w-full border p-2 rounded"
                    value={nuevoRegistro.calle}
                    onChange={(e) =>
                      setNuevoRegistro({ ...nuevoRegistro, calle: e.target.value })
                    }
                  />
                </label>

                <label>
                  Colonia:
                  <input
                    type="text"
                    className="w-full border p-2 rounded"
                    value={nuevoRegistro.colonia}
                    onChange={(e) =>
                      setNuevoRegistro({ ...nuevoRegistro, colonia: e.target.value })
                    }
                  />
                </label>

                <label>
                  Población:
                  <input
                    type="text"
                    className="w-full border p-2 rounded"
                    value={nuevoRegistro.poblacion}
                    onChange={(e) =>
                      setNuevoRegistro({ ...nuevoRegistro, poblacion: e.target.value })
                    }
                  />
                </label>

                <label>
                  Watts:
                  <input
                    type="number"
                    className="w-full border p-2 rounded"
                    value={nuevoRegistro.watts}
                    onChange={(e) =>
                      setNuevoRegistro({ ...nuevoRegistro, watts: e.target.value })
                    }
                  />
                </label>

                {/* 🔽 Select dinámico Tipo Poste */}
                <label>
                  Tipo Poste:
                  <select
                    className="w-full border p-2 rounded"
                    value={nuevoRegistro.tipo_poste}
                    onChange={(e) =>
                      setNuevoRegistro({ ...nuevoRegistro, tipo_poste: e.target.value })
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

                {/* 🔽 Select dinámico Tipo Lámpara */}
                <label>
                  Tipo Lámpara:
                  <select
                    className="w-full border p-2 rounded"
                    value={nuevoRegistro.tipo_lampara}
                    onChange={(e) =>
                      setNuevoRegistro({
                        ...nuevoRegistro,
                        tipo_lampara: e.target.value,
                      })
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
                  Dirección:
                  <input
                    type="text"
                    className="w-full border p-2 rounded bg-gray-100"
                    value={nuevoRegistro.direccion}
                    readOnly
                  />
                </label>

                <label>
                  Latitud:
                  <input
                    type="text"
                    className="w-full border p-2 rounded bg-gray-100"
                    value={nuevoRegistro.latitud}
                    readOnly
                  />
                </label>

                <label>
                  Longitud:
                  <input
                    type="text"
                    className="w-full border p-2 rounded bg-gray-100"
                    value={nuevoRegistro.longitud}
                    readOnly
                  />
                </label>
              </div>

              <div className="mt-6 flex justify-end gap-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🟦 Modal informativo de reporte/luminaria existente */}
      {isInfoModalOpen && reporteSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-lg">
            <h3 className="text-xl font-bold mb-4 text-blue-600">
              💡 Información de Luminaria
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <p><strong>Clave:</strong> {reporteSeleccionado.clave}</p>
              <p><strong>Calle:</strong> {reporteSeleccionado.calle}</p>
              <p><strong>Colonia:</strong> {reporteSeleccionado.colonia}</p>
              <p><strong>Población:</strong> {reporteSeleccionado.poblacion}</p>
              <p><strong>Tipo Poste:</strong> {reporteSeleccionado.tipo_poste_nombre}</p>
              <p><strong>Tipo Lámpara:</strong> {reporteSeleccionado.tipo_lampara_nombre}</p>
              <p><strong>Watts:</strong> {reporteSeleccionado.watts}</p>
              <p><strong>Latitud:</strong> {reporteSeleccionado.latitud}</p>
              <p><strong>Longitud:</strong> {reporteSeleccionado.longitud}</p>
            </div>

            <div className="mt-6 text-right">
              <button
                onClick={() => setIsInfoModalOpen(false)}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminMapLuminariaView;
