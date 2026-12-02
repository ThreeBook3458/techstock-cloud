import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Producto {
  _id?: string;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  precioCompra: number;
  precioVenta: number;
  stock: number;
  stockMinimo: number;
  activo: boolean;
}

export interface Movimiento {
  _id?: string;
  productoSku: string;
  productoNombre?: string;
  tipo: 'ENTRADA' | 'SALIDA';
  cantidad: number;
  motivo: string;
  fecha?: string;
}

@Injectable({
  providedIn: 'root'
})
export class InventarioService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api';

  getProductos(categoria?: string, buscar?: string): Observable<Producto[]> {
    let params = new HttpParams();
    if (categoria && categoria !== 'Todas') {
      params = params.set('categoria', categoria);
    }
    if (buscar && buscar.trim() !== '') {
      params = params.set('buscar', buscar.trim());
    }
    return this.http.get<Producto[]>(`${this.apiUrl}/productos`, { params });
  }

  crearProducto(producto: Producto): Observable<Producto> {
    return this.http.post<Producto>(`${this.apiUrl}/productos`, producto);
  }

  actualizarProducto(id: string, producto: Producto): Observable<Producto> {
    return this.http.put<Producto>(`${this.apiUrl}/productos/${id}`, producto);
  }

  eliminarProducto(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/productos/${id}`);
  }

  getMovimientos(): Observable<Movimiento[]> {
    return this.http.get<Movimiento[]>(`${this.apiUrl}/movimientos`);
  }

  registrarMovimiento(movimiento: Movimiento): Observable<Movimiento> {
    return this.http.post<Movimiento>(`${this.apiUrl}/movimientos`, movimiento);
  }
}