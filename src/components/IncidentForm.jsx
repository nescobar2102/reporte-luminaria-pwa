import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import incidentOptions from "../data/incidentOptions";

export default function IncidentForm({ onClose, latlng, direccion,clave,tipo_poste,tipo_lumi,watts }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [opciones, setOpciones] = useState([]);


  useEffect(() => {
    
      setOpciones(incidentOptions["LM"]);
    
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim() && !phone.trim()) {
      Swal.fire({
        icon: "warning",
        title: "⚠️ Campo requerido",
        text: "Debes ingresar al menos un correo electrónico o número celular.",
        confirmButtonText: '<span style="color: white;">Aceptar</span>',
        customClass: {
          popup: "shadow-lg",
          confirmButton:
            "bg-orange-500 hover:bg-orange-600 focus:ring focus:ring-orange-300 shadow px-4 py-2 rounded text-sm text-white font-semibold",
        },
        buttonsStyling: false,
      });
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("https://sasp-gala.138.201.173.117.nip.io/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
         clave,
          tipo_id: 3,
          nombre: name,
          email,
          celular: phone,
          descripcion: description,
          ubicacion_textual: direccion,
          latitud: parseFloat(latlng?.lat),
          longitud: parseFloat(latlng?.lng),
        }),
      });

      const result = await res.json();

      Swal.fire({
        icon: "success",
        title: "🎉 ¡Reporte enviado con éxito!",
        html: `<p><strong>Folio asignado:</strong></p><code style="font-size: 18px; color: #b91c1c;">${result.folio || "N/A"}</code>`,
        confirmButtonText: '<span style="color: white;">Aceptar</span>',
        customClass: {
          confirmButton:
            "bg-red-600 hover:bg-red-700 focus:ring focus:ring-red-400 shadow-md px-4 py-2 rounded text-sm",
        },
        buttonsStyling: false,
      }).then(() => {
        onClose();
      });
    } catch (error) {
      console.error("Error al enviar el reporte:", error);
      Swal.fire({
        icon: "error",
        title: "❌ Error",
        text: "Hubo un problema al enviar el reporte. Intenta más tarde.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in border border-gray-200"
      >
        <h2 className="text-2xl font-bold mb-3 text-center text-red-600 flex items-center justify-center gap-2">
          📌 Reportar Luminaria
        </h2>

        <div className="mb-2">
          <span className="text-sm font-semibold text-gray-600">Tipo de incidente:</span>
          <span className="ml-2 inline-block bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full">
            💡  Luminaria 
          </span>
        </div>

        <div className="mb-3">
          <label className="block text-gray-600 text-sm mb-1">📍 Dirección seleccionada:</label>
          <input
            type="text"
            readOnly
            value={direccion || "Dirección no disponible"}
            className="w-full p-2 border border-gray-300 rounded bg-gray-100 text-sm text-black"
          />
        </div>

        {latlng && (
          <p className="text-xs text-black mb-2">
            Coordenadas: Lat {latlng.lat.toFixed(5)}, Lng {latlng.lng.toFixed(5)}
          </p>
        )}
        <div className="mb-3">
          <label className="block text-sm text-gray-600 mb-1">Tipo Luminaria:</label>
          <input
            type="text"
            value={tipo_lumi}
             readOnly
             className="w-full p-2 border border-gray-300 rounded bg-gray-100 text-sm text-black"
          />
        </div>
        <div className="mb-3">
          <label className="block text-sm text-gray-600 mb-1">Tipo de Poste:</label>
          <input
            type="text"
            readOnly
            value={tipo_poste} 
            className="w-full p-2 border border-gray-300 rounded bg-gray-100 text-sm text-black"           
          />
        </div>
         <div className="mb-3">
          <label className="block text-sm text-gray-600 mb-1">Watts:</label>
          <input
            type="text"
            readOnly
            value={watts} 
            className="w-full p-2 border border-gray-300 rounded bg-gray-100 text-sm text-black"           
          />
        </div>
        <div className="mb-3">
          <label className="block text-sm text-gray-600 mb-1">Nombre completo:</label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded text-sm focus:ring focus:ring-red-300 text-black"
            placeholder="Ej. Juan Pérez"
          />
        </div>

        <div className="mb-3">
          <label className="block text-sm text-gray-600 mb-1">Correo electrónico:</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded text-sm focus:ring focus:ring-red-300 text-black"
            placeholder="Ej. nombre@correo.com"
          />
        </div>

        <div className="mb-3">
          <label className="block text-sm text-gray-600 mb-1">Teléfono celular:</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded text-sm focus:ring focus:ring-red-300 text-black"
            placeholder="Ej. 555-123-4567"
          />
        </div>

        <div className="mb-3">
          <label className="block text-sm text-gray-600 mb-1">Descripción:</label>
          <select
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded text-sm focus:ring focus:ring-red-300 text-black"
          >
            <option value="">Selecciona una opción</option>
            {opciones.map((opcion, i) => (
              <option key={i} value={opcion}>
                {opcion}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-between mt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
          >
            {submitting ? "Enviando..." : "Enviar reporte"}
          </button>
        </div>
      </form>
    </div>
  );
}
