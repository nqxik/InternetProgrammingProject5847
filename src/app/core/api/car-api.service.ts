import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Car } from '../../models/car.model';

export interface CarQuery {
  q?: string;
  brand?: string;
  type?: string;
  hpMin?: number;
  hpMax?: number;
}

@Injectable({ providedIn: 'root' })
export class CarApiService {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:3000';

  getCars(query?: CarQuery): Observable<Car[]> {
    let params = new HttpParams();

    // JSON Server supports:
    // q= (full-text search)
    // brand= (exact)
    // type= (exact)
    // horsepower_gte / horsepower_lte (range)
    if (query?.q) params = params.set('q', query.q);
    if (query?.brand) params = params.set('brand', query.brand);
    if (query?.type) params = params.set('type', query.type);
    if (query?.hpMin != null) params = params.set('horsepower_gte', String(query.hpMin));
    if (query?.hpMax != null) params = params.set('horsepower_lte', String(query.hpMax));

    return this.http.get<Car[]>(`${this.baseUrl}/cars`, { params });
  }

  getCarById(id: string): Observable<Car> {
    return this.http.get<Car>(`${this.baseUrl}/cars/${id}`);
  }

  addCar(payload: Omit<Car, 'id'>): Observable<Car> {
    return this.http.post<Car>(`${this.baseUrl}/cars`, payload);
  }
}
