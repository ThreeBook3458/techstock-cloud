import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InventarioService, Producto, Movimiento } from './services/inventario.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private inventarioService = inject(InventarioService);

  productos: Producto[] = [];
  movimientos: Movimiento[] = [];

  categorias: string[] = [
    'Procesadores',
    'Tarjetas Gráficas',
    'Memorias RAM',
    'Tarjetas Madre',
    'Fuentes de Poder',
    'Almacenamiento',
    'Monitores'
  ];

  // Secciones de navegación
  seccionActiva: 'inventario' | 'nuevo' | 'movimientos' = 'inventario';

  // Filtros
  categoriaSeleccionada = 'Todas';
  textoBusqueda = '';

  // Formulario Producto (Crear / Editar)
  modoEdicion = false;
  productoForm: Producto = this.inicializarProducto();

  // Formulario Movimiento
  movimientoForm: Movimiento = {
    productoSku: '',
    tipo: 'ENTRADA',
    cantidad: 1,
    motivo: ''
  };

  // Mensajes de estado y validación
  mensajeExito = '';
  mensajeError = '';

  ngOnInit(): void {
    this.cargarProductos();
    this.cargarMovimientos();
  }

  inicializarProducto(): Producto {
    return {
      sku: '',
      nombre: '',
      marca: '',
      categoria: 'Procesadores',
      precioCompra: 0,
      precioVenta: 0,
      stock: 0,
      stockMinimo: 2,
      activo: true
    };
  }

  cambiarSeccion(seccion: 'inventario' | 'nuevo' | 'movimientos'): void {
    this.seccionActiva = seccion;
    this.limpiarAlertas();
    if (seccion !== 'nuevo') {
      this.cancelarEdicion();
    }
  }

  limpiarAlertas(): void {
    this.mensajeExito = '';
    this.mensajeError = '';
  }

  // ==================== CONSULTAS Y FILTROS ====================

  cargarProductos(): void {
    this.inventarioService.getProductos(this.categoriaSeleccionada, this.textoBusqueda).subscribe({
      next: (data) => {
        this.productos = data;
      },
      error: () => {
        this.mensajeError = 'No se pudo conectar con la API de TechStock.';
      }
    });
  }

  cargarMovimientos(): void {
    this.inventarioService.getMovimientos().subscribe({
      next: (data) => {
        this.movimientos = data;
      },
      error: (err) => console.error('Error cargando movimientos:', err)
    });
  }

  filtrar(): void {
    this.cargarProductos();
  }

  limpiarFiltros(): void {
    this.categoriaSeleccionada = 'Todas';
    this.textoBusqueda = '';
    this.cargarProductos();
  }

  // ==================== CREAR Y ACTUALIZAR PRODUCTO ====================

  guardarProducto(): void {
    this.limpiarAlertas();

    if (!this.productoForm.sku.trim() || !this.productoForm.nombre.trim() || !this.productoForm.marca.trim()) {
      this.mensajeError = 'Por favor completa SKU, Nombre y Marca del componente.';
      return;
    }

    if (this.productoForm.precioCompra <= 0 || this.productoForm.precioVenta <= 0) {
      this.mensajeError = 'Los precios de compra y venta deben ser mayores a $0.';
      return;
    }

    if (this.productoForm.stock < 0 || this.productoForm.stockMinimo < 0) {
      this.mensajeError = 'El stock no puede ser un número negativo.';
      return;
    }

    if (this.modoEdicion && this.productoForm._id) {
      this.inventarioService.actualizarProducto(this.productoForm._id, this.productoForm).subscribe({
        next: () => {
          this.mensajeExito = `Componente "${this.productoForm.nombre}" actualizado correctamente en MongoDB Atlas.`;
          this.cancelarEdicion();
          this.cargarProductos();
          this.seccionActiva = 'inventario';
        },
        error: (err) => {
          this.mensajeError = err.error?.mensaje || 'Error al actualizar el componente.';
        }
      });
    } else {
      this.inventarioService.crearProducto(this.productoForm).subscribe({
        next: () => {
          this.mensajeExito = `Componente "${this.productoForm.nombre}" registrado en la nube.`;
          this.productoForm = this.inicializarProducto();
          this.cargarProductos();
          this.seccionActiva = 'inventario';
        },
        error: (err) => {
          this.mensajeError = err.error?.mensaje || 'Error al registrar el componente.';
        }
      });
    }
  }

  prepararEdicion(prod: Producto): void {
    this.limpiarAlertas();
    this.modoEdicion = true;
    this.productoForm = { ...prod };
    this.seccionActiva = 'nuevo';
  }

  cancelarEdicion(): void {
    this.modoEdicion = false;
    this.productoForm = this.inicializarProducto();
  }

  // ==================== ELIMINAR PRODUCTO ====================

  eliminarProducto(prod: Producto): void {
    if (!prod._id) return;
    const confirmar = confirm(`¿Estás seguro de eliminar el componente "${prod.nombre}" (${prod.sku}) de MongoDB Atlas?`);
    if (!confirmar) return;

    this.limpiarAlertas();
    this.inventarioService.eliminarProducto(prod._id).subscribe({
      next: () => {
        this.mensajeExito = `Componente "${prod.nombre}" eliminado correctamente de la base de datos.`;
        this.cargarProductos();
      },
      error: (err) => {
        this.mensajeError = err.error?.mensaje || 'Error al eliminar el producto.';
      }
    });
  }

  // ==================== REGISTRAR MOVIMIENTO ====================

  guardarMovimiento(): void {
    this.limpiarAlertas();

    if (!this.movimientoForm.productoSku || !this.movimientoForm.motivo.trim()) {
      this.mensajeError = 'Selecciona un producto e indica el motivo del movimiento.';
      return;
    }

    if (this.movimientoForm.cantidad <= 0) {
      this.mensajeError = 'La cantidad del movimiento debe ser al menos 1.';
      return;
    }

    this.inventarioService.registrarMovimiento(this.movimientoForm).subscribe({
      next: () => {
        this.mensajeExito = `Movimiento de ${this.movimientoForm.tipo} registrado y stock actualizado en la nube.`;
        this.movimientoForm = { productoSku: '', tipo: 'ENTRADA', cantidad: 1, motivo: '' };
        this.cargarProductos();
        this.cargarMovimientos();
      },
      error: (err) => {
        this.mensajeError = err.error?.mensaje || 'Error al registrar el movimiento.';
      }
    });
  }
}