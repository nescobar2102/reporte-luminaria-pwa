const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const sendConfirmationEmail = require('./sendEmail'); // Email helper
const axios = require('axios');
const nodemailer = require('nodemailer');
 
const app = express();
const port = 3001;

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
  user: 'reportes_user',
  password: 'SASP1234!',
  database: 'reportes_ciudadanos',
  port: 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

db.query('SELECT 1', (err) => {
  if (err) {
    console.error('❌ Error al probar conexión:', err);
  } else {
    console.log('✅ Conexión a MySQL funcionando NN');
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
   // const token = 'fjr7jmz940ir0ris';
   // const instanceId = 'instance138764';
	  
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


// enviar correo
app.get('/api/send', (req, res) => {
	console.log('Hola, tu endpoint está funcionando correctamente 🚀');
	const email = 'norbelysnaguanagua21@gmail.com';
	const folio = 'IN-00079';
	 sendConfirmationEmail(email, 'Ciudadano', folio);
  res.json({ message: 'Hola, tu endpoint está funcionando correctamente 🚀',email:email });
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
    SELECT r.*, t.icono AS tipo_icono, t.color AS tipo_color, t.nombre AS tipo_nombre
    FROM reports r
    INNER JOIN incident_types t ON r.tipo_id = t.id
    ORDER BY r.created_at DESC
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});

// Registrar nuevo reporte y enviar correo
app.post('/api/reports', (req, res) => {
  const {
    tipo_id, nombre, email, celular, descripcion,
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
      (tipo_id, nombre, email, celular, descripcion, ubicacion_textual, latitud, longitud, estatus, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pendiente', NOW(), NOW())
    `;

    db.query(
      insertQuery,
      [tipo_id, nombre, email, celular, descripcion, ubicacion_textual, lat, lng],
      (err, result) => {
        if (err) return res.status(500).json({ error: 'Error al registrar el reporte' });

        const id = result.insertId;
        const folio = `${tipoCodigo}-${String(id).padStart(5, '0')}`;

        const updateFolioQuery = 'UPDATE reports SET folio = ? WHERE id = ?';
       // db.query(updateFolioQuery, [folio, id], (errUpdate) => {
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
         
         /* if(celular){  
            const message = buildWhatsAppMessage(folio);
            console.log(`mensaje linea 239 ${message}`);
			      await sendWhatsAppMessage(celular, message);  
          }

          if (email) {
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
          }

          res.json({
            success: true,
            message: 'Reporte registrado exitosamente',
            folio,
            id,
          });*/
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