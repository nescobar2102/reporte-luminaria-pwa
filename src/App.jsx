// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import VistaInicial from "./pages/VistaInicial";
import BuscarFolio from "./pages/BuscarFolio";
import MapView from "./components/MapView";
import AdminMap from "./components/AdminMap";
import AdminMapLuminariaView from "./components/AdminMapLuminaria";
import ListadoReportes from "./pages/ListadoReportes";
import ListadoLuminaria from "./pages/ListadoLuminaria";
import Graficas from "./pages/Graficas";
import GraficasLuminarias from "./pages/GraficasLuminaria";

// Componente para proteger rutas privadas
function RutaPrivada({ children }) {
  const isAuth = localStorage.getItem("user");
  return isAuth ? children : <Navigate to="/inicio" />;
}

function App() {
  return (
    <Router>
      <Routes> 
        
        {/* ✅ Pantallas públicas */}

        <Route path="/login" element={<Login />} />

        {/* ✅ Pantallas protegidas */}
         <Route
          path="/inicio"
          element={
            <RutaPrivada>
              <VistaInicial />
            </RutaPrivada>
          }
        />
        <Route
          path="/buscar-folio"
          element={
            <RutaPrivada>
              <BuscarFolio />
            </RutaPrivada>
          }
        />
        <Route
          path="/mapa"
          element={
            <RutaPrivada>
              <MapView />
            </RutaPrivada>
          }
        />       
        <Route
          path="/reportes"
          element={
            <RutaPrivada>
              <ListadoReportes />
            </RutaPrivada>
          }
        />
        <Route
          path="/reporte-luminaria"
          element={
            <RutaPrivada>
              <ListadoLuminaria />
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
          path="/admin-luminaria"
          element={
            <RutaPrivada>
              <AdminMapLuminariaView />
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
          <Route
          path="/graficas-luminaria"
          element={
            <RutaPrivada>
              <GraficasLuminarias />
            </RutaPrivada>
          }
        />

        {/* ✅ Redirección por defecto si ruta no existe */}
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
