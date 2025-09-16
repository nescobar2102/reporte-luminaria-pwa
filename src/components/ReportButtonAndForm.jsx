// src/components/ReportButtonAndForm.jsx
import { useState, useEffect } from "react";
import IncidentForm from "./IncidentForm";

const incidentTypes = [
  { id: 1, label: "Incendio", icon: "🔥", codigo: "IN" },
  { id: 2, label: "Bache", icon: "🚧", codigo: "BC" },
  { id: 3, label: "Luminaria", icon: "💡", codigo: "LM" },
  { id: 4, label: "Basura acumulada", icon: "🗑️", codigo: "BA" },
  { id: 5, label: "Fuga de agua", icon: "💧", codigo: "FA" },
  { id: 6, label: "Corto eléctrico", icon: "⚡", codigo: "CE" },
  { id: 7, label: "Semáforo dañado", icon: "🚦", codigo: "SD" },
  { id: 8, label: "Ruido excesivo", icon: "📢", codigo: "RE" },
  { id: 9, label: "Animal en peligro", icon: "🐶", codigo: "AN" },
  { id: 10, label: "Sospecha de delito", icon: "🚨", codigo: "DE" },
  { id: 11, label: "Choque de vehículos", icon: "🚗", codigo: "CV" },
  { id: 12, label: "Árbol caído", icon: "🌳", codigo: "AC" },
];

const ReportButtonAndForm = ({ selectedPosition, direccionTextual, onReporteFinalizado, autoOpen = false }) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState({ id: 3, label: "Luminaria", icon: "💡", codigo: "LM" });
  const [showForm, setShowForm] = useState(false);

  // Abrir automáticamente el modal cuando se selecciona una posición
  useEffect(() => {
    if (autoOpen && selectedPosition) {
      setOpen(true);
      setShowForm(false);
      setSelected(null);
    }
  }, [selectedPosition, autoOpen]);

  const handleIncidentClick = (type) => {
    setSelected( { id: 3, label: "Luminaria", icon: "💡", codigo: "LM" });
    setOpen(false);
    setShowForm(true);
  };

  return (
    <>
      {/* Solo mostrar botón flotante si NO es autoOpen */}
      {!autoOpen && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-8 right-8 z-50 bg-gradient-to-r from-red-500 to-red-700 hover:from-red-600 hover:to-red-800 text-white px-6 py-4 rounded-full shadow-xl text-base font-semibold tracking-wide transition-all"
        >
          📍 Reportar incidente
        </button>
      )}

      {/* Modal de selección */}
      {open && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-2xl shadow-xl max-w-md w-full relative animate-fade-in">
            <h2 className="text-xl font-semibold mb-4 text-center">Selecciona el tipo de incidente</h2>

            <div className="grid grid-cols-3 gap-4">
              {incidentTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => handleIncidentClick(type)}
                  className={`border rounded-xl p-4 flex flex-col items-center justify-center shadow-sm text-center hover:scale-105 hover:shadow-lg transition-all duration-200 ${
                    selected?.id === type.id ? "bg-red-100 border-red-500" : "bg-white"
                  }`}
                >
                  <span className="text-3xl">{type.icon}</span>
                  <span className="mt-2 text-xs font-medium text-gray-800 leading-tight">
                    {type.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-6 flex justify-between items-center">
              <button
                onClick={() => setOpen(false)}
                className="text-sm text-gray-500 hover:underline"
              >
                Cancelar
              </button>
              {selected && (
                <span className="text-sm font-medium text-green-700">
                  Seleccionado: {selected.label}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Formulario de incidente */}
      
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
      
    </>
  );
};

export default ReportButtonAndForm;
