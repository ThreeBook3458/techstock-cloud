require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// 1. Conexión a MongoDB Atlas
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Conectado exitosamente a MongoDB Atlas (techstock_db)'))
  .catch((err) => console.error('Error al conectar a MongoDB Atlas:', err));

// 2. Esquemas y Modelos (mapeados a tus colecciones existentes)
const productoSchema = new mongoose.Schema({
  sku: String,
  nombre: String,
  marca: String,
  categoria: String,
  precioCompra: Number,
  precioVenta: Number,
  stock: Number,
  stockMinimo: Number,
  activo: Boolean
}, { collection: 'productos' });

const movimientoSchema = new mongoose.Schema({
  productoSku: String,
  productoNombre: String,
  tipo: String,
  cantidad: Number,
  motivo: String,
  fecha: Date
}, { collection: 'movimientos' });

const Producto = mongoose.model('Producto', productoSchema);
const Movimiento = mongoose.model('Movimiento', movimientoSchema);

// 3. Consulta 1: Obtener productos (con soporte para filtros desde el backend o frontend)
app.get('/api/productos', async (req, res) => {
  try {
    const { categoria, buscar } = req.query;
    const filtro = {};

    if (categoria && categoria !== 'Todas') {
      filtro.categoria = categoria;
    }
    if (buscar) {
      filtro.$or = [
        { nombre: { $regex: buscar, $options: 'i' } },
        { sku: { $regex: buscar, $options: 'i' } },
        { marca: { $regex: buscar, $options: 'i' } }
      ];
    }

    const productos = await Producto.find(filtro);
    res.json(productos);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al consultar productos', error: error.message });
  }
});

// 4. Consulta 2: Obtener historial de movimientos ordenado por fecha descendente
app.get('/api/movimientos', async (req, res) => {
  try {
    const movimientos = await Movimiento.find().sort({ fecha: -1 });
    res.json(movimientos);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al consultar movimientos', error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor API corriendo en http://localhost:${PORT}`);
});