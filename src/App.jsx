// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import VistaInicial from "./pages/VistaInicial";
import BuscarFolio from "./pages/BuscarFolio";
import MapView from "./components/MapView";
import AdminMap from "./components/AdminMap";
import ListadoReportes from "./pages/ListadoReportes";
import Graficas from "./pages/Graficas"; // 👈 NUEVO

// Componente para proteger rutas privadas
function RutaPrivada({ children }) {
  const isAuth = localStorage.getItem("user");
  return isAuth ? children : <Navigate to="/login" />;
}

function App() {
  return (
    <Router>
      <Routes>
        {/* ✅ Pantalla pública inicial */}
        <Route path="/" element={<VistaInicial />} />

        {/* ✅ Pantallas públicas */}
        <Route path="/buscar-folio" element={<BuscarFolio />} />
        <Route path="/mapa" element={<MapView />} />
        <Route path="/login" element={<Login />} />

        {/* ✅ Pantallas protegidas */}
        <Route
          path="/reportes"
          element={
            <RutaPrivada>
              <ListadoReportes />
            </RutaPrivada>
          }
        />
        <Route
          path="/admin"
          element={
            <RutaPrivada>
              <AdminMap />
            </RutaPrivada>
          }
        />
        <Route
          path="/graficas"
          element={
            <RutaPrivada>
              <Graficas />
            </RutaPrivada>
          }
        />

        {/* ✅ Redirección por defecto si ruta no existe */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
