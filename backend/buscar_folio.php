<?php
// Permitir acceso desde cualquier origen (solo para desarrollo local)
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

$conexion = new mysqli("localhost", "root", "", "reportes_ciudadanos");

if ($conexion->connect_error) {
    echo json_encode(["error" => "Error de conexión"]);
    exit();
}

$folio = isset($_GET['folio']) ? intval($_GET['folio']) : 0;

if ($folio <= 0) {
    echo json_encode([]);
    exit();
}

$sql = "SELECT * FROM reports WHERE id = $folio";
$resultado = $conexion->query($sql);

if ($resultado->num_rows > 0) {
    echo json_encode($resultado->fetch_assoc());
} else {
    echo json_encode([]);
}

$conexion->close();
