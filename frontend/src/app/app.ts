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

  // Filtros de búsqueda
  textoBusqueda: string = '';
  categoriaSeleccionada: string = 'Todas';
  categorias: string[] = [
    'Todas',
    'Procesadores',
    'Tarjetas Gráficas',
    'Memorias RAM',
    'Tarjetas Madre',
    'Fuentes de Poder',
    'Almacenamiento',
    'Monitores'
  ];

  cargando: boolean = false;
  errorMsg: string = '';

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando = true;
    this.errorMsg = '';

    this.inventarioService.getProductos(this.categoriaSeleccionada, this.textoBusqueda).subscribe({
      next: (data) => {
        this.productos = data;
        this.cargando = false;
      },
      error: (err) => {
        this.errorMsg = 'No se pudo conectar con la API de Node.js';
        this.cargando = false;
        console.error(err);
      }
    });

    this.inventarioService.getMovimientos().subscribe({
      next: (data) => {
        this.movimientos = data;
      },
      error: (err) => console.error(err)
    });
  }

  filtrarProductos(): void {
    this.inventarioService.getProductos(this.categoriaSeleccionada, this.textoBusqueda).subscribe({
      next: (data) => this.productos = data,
      error: (err) => console.error(err)
    });
  }

  limpiarFiltros(): void {
    this.textoBusqueda = '';
    this.categoriaSeleccionada = 'Todas';
    this.filtrarProductos();
  }
}