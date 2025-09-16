import { useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/EColor.png"; // asegúrate de que esté en esa ruta

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch("https://138.201.173.117.nip.io/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (data.success) {
        localStorage.setItem("user", JSON.stringify(data.user));
        navigate("/luminaria");
      } else {
        setError(data.message || "Credenciales incorrectas");
      }
    } catch (err) {
      console.error("Error al iniciar sesión:", err);
      setError("Error de conexión con el servidor");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f8fafc] to-[#e2e8f0] text-gray-800 flex items-center justify-center relative px-4">
      <div className="flex flex-col items-center gap-6">
        <img
          src={logo}
          alt="Energie Consultores"
          className="w-40 max-w-xs mx-auto"
        />

        <form
          onSubmit={handleLogin}
          className="bg-white p-6 rounded-2xl shadow-xl w-full max-w-sm border border-gray-300"
        >
          <h2 className="text-xl font-bold text-center mb-4 text-red-600">
            🔐 Iniciar sesión
          </h2>

          {error && <p className="text-red-600 text-sm mb-3">{error}</p>}

          <label className="block mb-1 text-sm font-medium">Correo electrónico:</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full mb-4 p-2 border border-gray-300 rounded text-sm focus:ring focus:ring-red-200"
            placeholder="ejemplo@correo.com"
          />

          <label className="block mb-1 text-sm font-medium">Contraseña:</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleLogin(e);
            }}
            className="w-full mb-4 p-2 border border-gray-300 rounded text-sm focus:ring focus:ring-red-200"
            placeholder="••••••••"
          />

          <button
            type="submit"
            className="w-full bg-red-600 hover:bg-red-700 text-white py-2 rounded font-semibold transition"
          >
            Ingresar
          </button>
        </form>
      </div>

      <button
        onClick={() => navigate("/")}
        className="fixed bottom-6 right-6 bg-white text-[#0f172a] font-semibold px-5 py-2 rounded-full shadow hover:bg-gray-100 transition"
      >
        ⬅ Regresar al inicio
      </button>
    </div>
  );
}
