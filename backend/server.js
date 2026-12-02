require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ==================== MODELOS DE MONGOOSE ====================

const productoSchema = new mongoose.Schema({
  sku: { type: String, required: true, unique: true },
  nombre: { type: String, required: true },
  marca: { type: String, required: true },
  categoria: { type: String, required: true },
  precioCompra: { type: Number, required: true },
  precioVenta: { type: Number, required: true },
  stock: { type: Number, required: true },
  stockMinimo: { type: Number, required: true },
  activo: { type: Boolean, default: true }
}, { collection: 'productos' });

const movimientoSchema = new mongoose.Schema({
  productoSku: { type: String, required: true },
  productoNombre: { type: String, required: true },
  tipo: { type: String, enum: ['ENTRADA', 'SALIDA'], required: true },
  cantidad: { type: Number, required: true },
  motivo: { type: String, required: true },
  fecha: { type: Date, default: Date.now }
}, { collection: 'movimientos' });

const Producto = mongoose.model('Producto', productoSchema);
const Movimiento = mongoose.model('Movimiento', movimientoSchema);

// ==================== RUTAS: PRODUCTOS (CRUD) ====================

// 1. CONSULTAR productos (GET)
app.get('/api/productos', async (req, res) => {
  try {
    const { categoria, buscar } = req.query;
    let filtro = {};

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

// 2. REGISTRAR nuevo producto (POST)
app.post('/api/productos', async (req, res) => {
  try {
    const { sku, nombre, marca, categoria, precioCompra, precioVenta, stock, stockMinimo } = req.body;

    if (!sku || !nombre || !marca || !categoria || precioCompra == null || precioVenta == null || stock == null) {
      return res.status(400).json({ mensaje: 'Todos los campos principales son obligatorios.' });
    }

    if (precioCompra < 0 || precioVenta < 0 || stock < 0) {
      return res.status(400).json({ mensaje: 'Los precios y el stock no pueden ser negativos.' });
    }

    const existente = await Producto.findOne({ sku: sku.trim().toUpperCase() });
    if (existente) {
      return res.status(400).json({ mensaje: `Ya existe un producto con el SKU ${sku}.` });
    }

    const nuevoProducto = new Producto({
      sku: sku.trim().toUpperCase(),
      nombre: nombre.trim(),
      marca: marca.trim(),
      categoria,
      precioCompra: Number(precioCompra),
      precioVenta: Number(precioVenta),
      stock: Number(stock),
      stockMinimo: Number(stockMinimo || 2),
      activo: true
    });

    const guardado = await nuevoProducto.save();
    res.status(201).json(guardado);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al registrar producto', error: error.message });
  }
});

// 3. ACTUALIZAR producto (PUT)
app.put('/api/productos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { sku, nombre, marca, categoria, precioCompra, precioVenta, stock, stockMinimo, activo } = req.body;

    if (!sku || !nombre || !marca || !categoria) {
      return res.status(400).json({ mensaje: 'Faltan campos obligatorios para actualizar.' });
    }

    const actualizado = await Producto.findByIdAndUpdate(
      id,
      {
        sku: sku.trim().toUpperCase(),
        nombre: nombre.trim(),
        marca: marca.trim(),
        categoria,
        precioCompra: Number(precioCompra),
        precioVenta: Number(precioVenta),
        stock: Number(stock),
        stockMinimo: Number(stockMinimo),
        activo
      },
      { new: true, runValidators: true }
    );

    if (!actualizado) {
      return res.status(404).json({ mensaje: 'Producto no encontrado.' });
    }

    res.json(actualizado);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al actualizar producto', error: error.message });
  }
});

// 4. ELIMINAR producto (DELETE)
app.delete('/api/productos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const eliminado = await Producto.findByIdAndDelete(id);

    if (!eliminado) {
      return res.status(404).json({ mensaje: 'Producto no encontrado para eliminar.' });
    }

    res.json({ mensaje: 'Producto eliminado correctamente', producto: eliminado });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al eliminar producto', error: error.message });
  }
});

// ==================== RUTAS: MOVIMIENTOS ====================

// 5. CONSULTAR historial de movimientos (GET)
app.get('/api/movimientos', async (req, res) => {
  try {
    const movimientos = await Movimiento.find().sort({ fecha: -1 });
    res.json(movimientos);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al consultar movimientos', error: error.message });
  }
});

// 6. REGISTRAR movimiento y actualizar stock (POST)
app.post('/api/movimientos', async (req, res) => {
  try {
    const { productoSku, tipo, cantidad, motivo } = req.body;

    if (!productoSku || !tipo || !cantidad || !motivo) {
      return res.status(400).json({ mensaje: 'Todos los campos del movimiento son obligatorios.' });
    }

    if (cantidad <= 0) {
      return res.status(400).json({ mensaje: 'La cantidad debe ser mayor a 0.' });
    }

    const producto = await Producto.findOne({ sku: productoSku });
    if (!producto) {
      return res.status(404).json({ mensaje: 'El producto seleccionado no existe.' });
    }

    if (tipo === 'SALIDA' && producto.stock < cantidad) {
      return res.status(400).json({ mensaje: `Stock insuficiente. Disponible: ${producto.stock} uds.` });
    }

    producto.stock = tipo === 'ENTRADA'
      ? producto.stock + Number(cantidad)
      : producto.stock - Number(cantidad);
    await producto.save();

    const nuevoMovimiento = new Movimiento({
      productoSku: producto.sku,
      productoNombre: producto.nombre,
      tipo,
      cantidad: Number(cantidad),
      motivo: motivo.trim(),
      fecha: new Date()
    });

    const guardado = await nuevoMovimiento.save();
    res.status(201).json(guardado);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al registrar movimiento', error: error.message });
  }
});

// ==================== CONEXIÓN A MONGODB ATLAS ====================

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Conectado exitosamente a MongoDB Atlas (techstock_db)');
    app.listen(PORT, () => {
      console.log(`Servidor API corriendo en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Error al conectar con MongoDB Atlas:', err.message);
  });