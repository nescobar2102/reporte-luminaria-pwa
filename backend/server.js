const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const axios = require('axios');
const multer = require("multer");
const nodemailer = require('nodemailer');
const XLSX = require("xlsx");


const app = express();
// ⬇️ aumenta el límite a 50mb (puedes subirlo más si tu archivo es gigante)
app.use(express.json({ limit: "50mb" }));

const upload = multer({ storage: multer.memoryStorage() });

const port = 3002;


const corsOptions = {
  origin: true, 
  methods: 'POST, GET, PUT, DELETE, OPTIONS',
  allowedHeaders: ['Content-Type'],
  credentials: true,
  preflightContinue: true
};

app.use(cors(corsOptions));
app.options('/{*any}', cors(corsOptions));

// ✅ Middleware
app.use(express.json());

// ✅ MySQL Connection
// ================= MYSQL =================
const db = mysql.createPool({
  host: '127.0.0.1',
  user: 'reportes_luminaria',
  password: 'SASPLUM1234!',
  database: 'reportes_luminaria',
  port: 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

db.query('SELECT 1', (err) => {
  if (err) {
    console.error('❌ Error al probar conexión:', err);
  } else {
    console.log('✅ Conexión a MySQL funcionando');
  }
});

// Configuración transporte con Gmail
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587, 
  secure: false, // false para STARTTLS
  auth: {
   user: "systemnane22@gmail.com",
    pass: "jpjtjajbstspicnv"
  },
  tls: {
    rejectUnauthorized: false
  },
  connectionTimeout: 10000, // 10 segundos
  greetingTimeout: 10000
});

 transporter.verify((error, success) => {
   if (error) {
     console.error("Error de conexión:", error);
   } else {
     console.log("Servidor listo para enviar correos");
   }
 });


// Ruta para enviar email
app.post('/api/send-email', async (req, res) => {
  const { to, subject, text } = req.body;

  try {
    
    transporter.verify((error, success) => {
      if (error) {
      console.error("Error de conexión:", error);
      } else {
      console.log("Servidor listo para enviar correos");
      }
    });
    
    await transporter.sendMail({
      from: '"Mi App" <norbelysnaguanagua21@gmail.com>',
      to,
      subject,
      text
    });
    res.json({ message: 'Correo enviado con éxito' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error enviando el correo' });
  }
});

// ✅ Routes 
const sendWhatsAppMessage = async (phoneNumber, message) => {
  try {
 
    
  const token = 'f71systu1i2r1bwp';
    const instanceId = 'instance140133';
    const url = `https://api.ultramsg.com/${instanceId}/messages/chat`;

    // Creamos el payload en formato x-www-form-urlencoded
    const params = new URLSearchParams({
      token,
      to: phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`,
      body: message
    });

    const response = await axios.post(url, params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    console.log('WhatsApp API Response:', response.data);
    return response.data;

  } catch (error) {
    console.error('Error enviando WhatsApp:', error.response?.data || error.message);
    throw error;
  }
};

// Función para construir el mensaje
const buildWhatsAppMessage = (folio) => {
  return ` ¡Tu reporte fue recibido correctamente!. Gracias por usar SASP para reportar una incidencia. Este es tu folio de seguimiento #${folio}.`;
};


// Endpoint para enviar mensajes
app.post('/api/send-whatsapp', async (req, res) => {
  try {
    const { phoneNumber, folio } = req.body;

    if (!phoneNumber || !folio) {
      return res.status(400).json({ error: 'Faltan parámetros' });
    }

    const message = buildWhatsAppMessage(folio);
   const result =  await sendWhatsAppMessage(phoneNumber, message);
   

    res.json({ success: true, result });
  } catch (error) {
      console.error("❌ Error en sendWhatsAppMessage:", JSON.stringify(error, null, 2));
    res.status(500).json({ error: 'Error enviando mensaje de WhatsApp' });
  }
});
 

// Obtener tipos de incidente
app.get('/api/incident-types', (req, res) => {
  db.query('SELECT * FROM incident_types', (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});



// Obtener todos los reportes
app.get('/api/reports', (req, res) => {
  const sql = ` 
      SELECT  
          r.*, 
          rep.*, 
          tp.nombre AS tipo_poste_nombre,
          tl.nombre AS tipo_nombre
      FROM reports r
      INNER JOIN luminarias  rep
          ON r.clave = rep.clave
      LEFT JOIN type_poste tp 
          ON rep.tipo_poste = tp.codigo
      LEFT JOIN type_lamp tl 
          ON rep.tipo_lampara = tl.codigo
      ORDER BY r.id ASC; 
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});
 
// Registrar nuevo reporte y enviar correo
app.post('/api/reports', (req, res) => {
  const {
    tipo_id, nombre, email, celular, descripcion,clave,
    ubicacion_textual, latitud, longitud
  } = req.body;

  const lat = parseFloat(latitud);
  const lng = parseFloat(longitud);

  if (!tipo_id || isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ error: 'Datos inválidos: tipo_id, latitud o longitud' });
  }

  if (!email?.trim() && !celular?.trim()) {
    return res.status(400).json({
      error: 'Debes ingresar al menos un dato de contacto: correo o celular',
    });
  }

  const getCodigoQuery = 'SELECT codigo FROM incident_types WHERE id = ? LIMIT 1';
  db.query(getCodigoQuery, [tipo_id], (err, resultCodigo) => {
    console.log("err",err);
    if (err || resultCodigo.length === 0) {
      return res.status(500).json({ error: 'No se pudo obtener el código del tipo de incidente' });
    }

    const tipoCodigo = resultCodigo[0].codigo;

    const insertQuery = `
      INSERT INTO reports
      (tipo_id, nombre, email, celular, descripcion, ubicacion_textual, latitud, longitud, estatus, created_at, updated_at,clave)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pendiente', NOW(), NOW(),?)
    `;

    db.query(
      insertQuery,
      [tipo_id, nombre, email, celular, descripcion, ubicacion_textual, lat, lng,clave],
      (err, result) => {
        if (err) return res.status(500).json({ error: 'Error al registrar el reporte' });

        const id = result.insertId;
        const folio = `${tipoCodigo}-${String(id).padStart(5, '0')}`;

        const updateFolioQuery = 'UPDATE reports SET folio = ? WHERE id = ?';
 
       db.query(updateFolioQuery, [folio, id], async (errUpdate) => {
          if (errUpdate) {
            return res.status(500).json({ error: 'Error al guardar el folio generado' });
          }
       let notificaciones =[];
          if(celular){  
            try{
                const message = buildWhatsAppMessage(folio);
            console.log(`mensaje linea 239 ${message}`);
            await sendWhatsAppMessage(celular, message);  
            notificaciones.push("What enviado")
            }catch (err){
           console.error(`error al enviar what ${err.message}`);
            notificaciones.push("no se envio el What")
            }          
          }

          if (email) {
            try{
               console.log(`envio de correo linea 245 ${email}`);
           transporter.sendMail({
                from: '"SASP" <systemnane22@gmail.com>',
                to: email,
                subject:'Confirmación de reporte ciudadano',
                html: `
                <div style="font-family:sans-serif;">
                  <h2>📌 ¡Tu reporte fue recibido correctamente!</h2>
                  <p>Hola <strong>${nombre || 'Ciudadano'}</strong>,</p>
                  <p>Gracias por usar SASP para reportar una incidencia. Este es tu folio de seguimiento:</p>
                  <p style="font-size:18px; color:#b91c1c;"><strong>${folio}</strong></p>
                  <p>Puedes consultar el estado de tu reporte en la plataforma.</p>
                  <br/>
                  <p style="font-size:13px; color:gray;">Este correo fue generado automáticamente. No respondas a este mensaje.</p>
                </div>
              `
            });
            notificaciones.push("correo enviado")
            }catch(err){
              console.error("error al enviar el correo", err.message)
              notificaciones.push("no se pudo enviar el correo")
            }           
          }

          res.json({
            success: true,
            message: 'Reporte registrado exitosamente',
            folio,
            id,
            notificaciones
          });          
        });
      }
    );
  });
});
// Buscar por folio
app.get('/api/folio/:folio', (req, res) => {
  let folio = req.params.folio?.trim().toUpperCase();

  // Validar y normalizar
  const match = folio.match(/^([A-Z]{2})-?(\d{5})$/);
  if (!match) {
    return res.status(400).json({ error: 'Formato de folio inválido SASP' });
  }

  // Si ya tiene guion lo deja igual, si no, lo agrega
  if (!folio.includes('-')) {
    folio = `${match[1]}-${match[2]}`;
  }

  const sql = `
    SELECT 
      r.folio,
      r.descripcion,
      r.estatus,
      r.latitud AS lat,
      r.longitud AS lng,
      r.created_at AS fecha,
      t.nombre AS tipo_nombre,
      (
        SELECT COUNT(*) FROM reports WHERE tipo_id = r.tipo_id
      ) AS total_mismo_tipo
    FROM reports r
    INNER JOIN incident_types t ON r.tipo_id = t.id
    WHERE r.folio = ?
  `;

  db.query(sql, [folio], (err, results) => {
    if (err) return res.status(500).json({ error: 'Error al buscar el reporte' });
    res.json(results);
  });
});

// Atender reporte
app.patch('/api/reports/:id/resolve', (req, res) => {
  const { id } = req.params;
  const fechaActual = new Date().toISOString().slice(0, 19).replace("T", " ");

  const sql = `
    UPDATE reports 
    SET estatus = 'Finalizado', fecha_finalizado = ?, updated_at = NOW()
    WHERE id = ?
  `;

  db.query(sql, [fechaActual, id], (err, result) => {
    if (err) {
      console.error("❌ Error al actualizar reporte:", err);
      return res.status(500).json({ error: "Error al actualizar el reporte" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Reporte no encontrado" });
    }

    res.json({ success: true, message: "Reporte atendido correctamente" });
  });
});

// Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  console.log("📥 Email:", email);
  console.log("📥 Password:", password);

  const sql = 'SELECT * FROM users WHERE email = ? AND `password` = ?';

  db.query(sql, [email, password], (err, results) => {
    if (err) {
      console.error("❌ Error en login:", JSON.stringify(err, null, 2));
      return res.status(500).json({ error: 'Error en el servidor1', detalle: err });
    }

    if (results.length > 0) {
      res.json({ success: true, user: results[0] });
    } else {
      res.status(401).json({ success: false, message: 'Credenciales incorrectas' });
    }
  });
});
 
// Helpers
const normalizeKey = (s) =>
  String(s || "")
    .normalize("NFD")                       // quitar acentos
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");             // dejar solo letras y números (quita espacios, puntos, /, etc.)
 

const parseBool = (v) => {
  if (v === true || v === 1) return true;
  const s = String(v || "").trim().toLowerCase();
  return ["x", "si", "sí", "yes", "true", "1", "ok"].includes(s);
};

const parseNumber = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const cleaned = String(v).replace(/[^\d\-.]/g, ""); // borrar letras, m, comas, etc
  const n = parseFloat(cleaned);
  return isNaN(n) ? null : n;
};
 
 // Endpoint
app.post("/api/upload-file", upload.single("file"), async (req, res) => {
  let jsonData;

  try {
    // 1) Obtener datos (Excel o JSON)
    if (req.file) {
      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      jsonData = XLSX.utils.sheet_to_json(sheet, { defval: "", raw: false });
    } else if (Array.isArray(req.body) && req.body.length > 0) {
      jsonData = req.body;
    } else {
      return res.status(400).json({ error: "No se envió archivo ni JSON válido." });
    }

    // 2) Normalizar claves
    const normalizedRows = jsonData.map((row) => {
      const nr = {};
      for (const k of Object.keys(row)) {
        const nk = normalizeKey(k);
        nr[nk] = row[k];
      }
      if (!("CLAVEFOTO" in nr) && "CLAVE" in nr) nr["CLAVEFOTO"] = nr["CLAVE"];
      return nr;
    });

    // 3) Validar columnas
    const required = [
      "CONSECUTIVO", "FECHA", "CALLE", "COLONIA", "POBLACION",
      "TIPODEPOSTE", "TIPOLAMPARA", "WATTS", "BUENO", "ROTA", "24HRS",
      "OBSERVACIONES", "LATITUD", "LONGITUD", "ALTITUD", "CLAVEFOTO"
    ];
    const first = normalizedRows[0] || {};
    const missing = required.filter((r) => !(r in first));
    if (missing.length > 0) {
      return res.status(400).json({
        error: "Faltan columnas en el archivo",
        faltantes: missing,
        ejemplo_headers_normalizados: Object.keys(first),
      });
    }

    // 4) Generar valores para INSERT
    const values = normalizedRows.map((nr) => {
      const consecutivo = parseNumber(nr["CONSECUTIVO"]) || null;
      const fecha = nr["FECHA"] ? `'${nr["FECHA"]}'` : "null"; // ya viene como string
      const calle = nr["CALLE"] ? `'${nr["CALLE"]}'` : "null";
      const colonia = nr["COLONIA"] ? `'${nr["COLONIA"]}'` : "null";
      const poblacion = nr["POBLACION"] ? `'${nr["POBLACION"]}'` : "null";
      const tipo_poste = nr["TIPODEPOSTE"] ? `'${nr["TIPODEPOSTE"]}'` : "null";
      const tipo_lampara = parseNumber(nr["TIPOLAMPARA"]) || null;
      const watts = parseNumber(nr["WATTS"]) || null;
      const bueno = parseBool(nr["BUENO"]) ? 1 : 0;
      const rota = parseBool(nr["ROTA"]) ? 1 : 0;
      const hrs24 = parseBool(nr["24HRS"]) ? 1 : 0;
      const observaciones = nr["OBSERVACIONES"] ? `'${nr["OBSERVACIONES"]}'` : "null";
      const latitud = parseNumber(nr["LATITUD"]) || null;
      const longitud = parseNumber(nr["LONGITUD"]) || null;
      const altitud = parseNumber(nr["ALTITUD"]) || null;
      const clave = nr["CLAVEFOTO"] ? `'${nr["CLAVEFOTO"]}'` : "null";

      return `(${consecutivo}, ${fecha}, ${calle}, ${colonia}, ${poblacion},
        ${tipo_poste}, ${tipo_lampara}, ${watts}, ${bueno}, ${rota}, ${hrs24},
        ${observaciones}, ${latitud}, ${longitud}, ${altitud}, ${clave})`;
    });

    // 5) Insertar en lotes (ej. 500 registros por query)
    const chunkSize = 500;
    for (let i = 0; i < values.length; i += chunkSize) {
      const chunk = values.slice(i, i + chunkSize);
      const sql = `
        INSERT INTO luminarias
        (consecutivo, fecha, calle, colonia, poblacion, tipo_poste, tipo_lampara,
         watts, bueno, rota, hrs24, observaciones, latitud, longitud, altitud, clave)
        VALUES ${chunk.join(", ")};
      `;
      console.log("👉 Ejecutando batch:", i / chunkSize + 1);
      await new Promise((resolve, reject) => {
        db.query(sql, (err) => {
          if (err) {
            console.error("❌ Error al insertar batch:", err);
            reject(err);
          } else {
            console.log(`✅ Insert batch con ${chunk.length} filas`);
            resolve();
          }
        });
      });
    }

    res.json({ message: `✅ Se insertaron ${values.length} filas` });
  } catch (err) {
    console.error("❌ Error upload-file:", err);
    res.status(500).json({ error: "Error al procesar e insertar los datos" });
  }
});

app.get('/api/reports-luminarias',(req,res)=> {  
    const sql = `
    SELECT 
    r.*,tp.nombre as tipo_poste_nombre,tl.nombre as tipo_lampara_nombre
      FROM luminarias r
      LEFT JOIN type_poste tp 
          ON r.tipo_poste = tp.codigo
        LEFT JOIN type_lamp tl 
          ON r.tipo_lampara = tl.codigo
      ORDER BY r.consecutivo ASC;
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
 
});



// Obtener tipos de poste
app.get('/api/type_poste', (req, res) => {
  db.query('SELECT * FROM type_poste', (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});


// Obtener tipos de lampara
app.get('/api/type_lamp', (req, res) => {
  db.query('SELECT * FROM type_lamp', (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});


app.put('/api/reports-luminarias-edit/:id', (req, res) => {
  const { id } = req.params;

  const {
    calle,
    colonia,
    poblacion, 
    tipo_lampara,
    tipo_poste,
    watts,
    latitud,
    longitud,
    clave
  } = req.body;

  const sql = `
    UPDATE luminarias
    SET
      calle = ?,
      colonia = ?,
      poblacion = ?,
      tipo_lampara = ?,
      tipo_poste = ?,
      watts = ?,
      latitud = ?,
      longitud = ?,
      clave = ?
    WHERE consecutivo = ?
  `;

  const valores = [
    calle,
    colonia,
    poblacion, 
    tipo_lampara,
    tipo_poste,
    watts,
    latitud,
    longitud,
    clave,
    id // consecutivo
  ];

  db.query(sql, valores, (err, result) => {
    if (err) {
      console.error("❌ Error al actualizar reporte:", err);
      return res.status(500).json({ error: "Error al actualizar el reporte" });
    }

    return res.json({ message: "✅ Reporte actualizado correctamente" });
  });
});



app.post('/api/reports-luminarias-create', (req, res) => {
  const {
    clave,
    calle,
    colonia,
    poblacion,
    tipo_lampara,
    tipo_poste,
    watts,
    latitud,
    longitud, 
  } = req.body;

  // 1️⃣ Obtener el último consecutivo
  const getLastConsecutivo = `SELECT IFNULL(MAX(consecutivo), 0) + 1 AS nuevoConsecutivo FROM luminarias;`;

  db.query(getLastConsecutivo, (err, result) => {
    if (err) {
      console.error('❌ Error al obtener el último consecutivo:', err);
      return res.status(500).json({ error: 'Error al obtener el consecutivo' });
    }

    const nuevoConsecutivo = result[0].nuevoConsecutivo;

    // 2️⃣ Insertar el nuevo registro con el consecutivo calculado
    const insertQuery = `
      INSERT INTO luminarias 
      (consecutivo, clave, calle, colonia, poblacion, tipo_lampara, tipo_poste, watts, latitud, longitud, fecha)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?,  NOW())
    `;

    const valores = [
      nuevoConsecutivo,
      clave,
      calle,
      colonia,
      poblacion,
      tipo_lampara,
      tipo_poste,
      watts,
      latitud,
      longitud
    ];

    db.query(insertQuery, valores, (err2, result2) => {
      if (err2) {
        console.error('❌ Error al insertar luminaria:', err2);
        return res.status(500).json({ error: 'Error al insertar luminaria' });
      }

      res.json({
        message: '✅ Luminaria creada correctamente',
        consecutivo: nuevoConsecutivo,
        insertedId: result2.insertId
      });
    });
  });
});
 

// sirve tu frontend compilado
app.use(express.static(__dirname + "/dist"));

// en lugar de app.get("*", …)
app.get(/.*/, (req, res) => {
  res.sendFile(__dirname + "/dist/index.html");
});
 
// Start server
app.listen(port, '0.0.0.0', () => {
  console.log(`🚀 Servidor backend disponible en http://0.0.0.0:${port}`);
});