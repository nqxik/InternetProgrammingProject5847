import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { forkJoin } from 'rxjs';

import { CarApiService } from '../../core/api/car-api.service';
import { ComparisonStorageService, SavedComparisonSet } from '../../core/storage/comparison-storage.service';
import { Car } from '../../models/car.model';

type SpecKey =
  | 'price' | 'horsepower' | 'topSpeed' | 'zeroTo100' | 'torqueNm'
  | 'drivetrain' | 'transmission' | 'year' | 'type';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
  <div class="page">
    <!-- TOP HEADER -->
    <header class="topbar">
      <div class="brand">
        <div class="logo">⚡</div>
        <div class="brandText">
          <div class="name">Comparison App</div>
          <div class="sub">Compare • differences highlighted</div>
        </div>
      </div>

      <nav class="nav">
        <a routerLink="/catalog" routerLinkActive="active">Catalog</a>
        <a routerLink="/compare" routerLinkActive="active">
          Compare <span class="pill">{{ currentIds().length }}</span>
        </a>
        <a routerLink="/add" routerLinkActive="active">Add car</a>
      </nav>
    </header>

    <div class="top">
      <div>
        <h1>Compare</h1>
        <div class="sub2">Sticky header • saved comparisons • safe image fallback</div>
      </div>
      <div class="topActions">
        <a class="btn ghost" routerLink="/catalog">← Back</a>
        <button class="btn ghost" (click)="clearCurrent()">Clear current</button>
      </div>
    </div>

    <div class="panel glass">
      <div class="panelRow">
        <div>
          <div class="title">Current selection</div>
          <div class="muted">{{ currentIds().length }} selected (need 2–3)</div>
        </div>

        <div class="right">
          <input class="input" placeholder="Name this comparison (optional)" [value]="saveName()" (input)="setSaveName($event)" />
          <button class="btn primary" (click)="saveCurrentSet()" [disabled]="cars().length < 2">Save</button>
        </div>
      </div>

      <div class="saved" *ngIf="savedSets().length">
        <div class="savedTitle">Saved comparisons</div>

        <div class="savedGrid">
          <div class="savedCard" *ngFor="let s of savedSets()">
            <div class="savedName">{{ s.name }}</div>
            <div class="savedMeta">{{ s.carIds.length }} cars • {{ s.createdAt | date:'medium' }}</div>
            <div class="savedBtns">
              <button class="btn small" (click)="loadSaved(s)">Load</button>
              <button class="btn small ghost" (click)="deleteSaved(s)">Delete</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="status" *ngIf="loading()">Loading cars…</div>

    <div class="empty glass" *ngIf="!loading() && cars().length < 2">
      <div class="big">Select 2–3 cars from the Catalog</div>
      <div class="muted">Go to Catalog, click “Add to compare”, then come back here.</div>
      <a class="btn primary" routerLink="/catalog">Open Catalog</a>
    </div>

    <div class="tableWrap glass" *ngIf="!loading() && cars().length >= 2">
      <table class="table">
        <thead>
          <tr>
            <th class="stickyCol specHead">Spec</th>
            <th *ngFor="let c of cars()" class="carHead">
              <div class="carHeader">
                <img
                  class="carImg"
                  [src]="c.imageUrl"
                  [alt]="c.brand + ' ' + c.model"
                  referrerpolicy="no-referrer"
                  (error)="onImgError($event)" />

                <div class="carInfo">
                  <div class="carName">{{ c.brand }} {{ c.model }}</div>
                  <div class="carSub">
                    <span class="pill2">{{ c.type }}</span>
                    <span class="muted">•</span>
                    <span class="muted">{{ c.year ?? '—' }}</span>
                  </div>
                </div>

                <button class="x" (click)="removeFromCurrent(c.id)" title="Remove">✕</button>
              </div>
            </th>
          </tr>
        </thead>

        <tbody>
          <tr *ngFor="let row of rows">
            <td class="stickyCol spec">{{ row.label }}</td>

            <td *ngFor="let c of cars()"
                [class.diffCell]="isDiff(row.key)"
                [class.bestCell]="row.best && isBest(row.key, c)"
                [class.worstCell]="row.worst && isWorst(row.key, c)">
              <div class="cell">
                <div class="value">{{ format(row.key, c) }}</div>
                <div class="mini" *ngIf="row.mini">{{ row.mini(c) }}</div>
              </div>
            </td>
          </tr>

          <tr>
            <td class="stickyCol spec">Extras</td>
            <td *ngFor="let c of cars()">
              <div class="extras">
                <span class="chip" *ngFor="let ex of c.extras.slice(0, 10)">{{ ex }}</span>
                <span class="muted" *ngIf="c.extras.length > 10">+{{ c.extras.length - 10 }} more</span>
              </div>
            </td>
          </tr>

        </tbody>
      </table>
    </div>
  </div>
  `,
  styles: [`
    .page{ max-width:1240px; margin:0 auto; padding: 14px 18px 24px; }

    .topbar{
      position: sticky; top:0; z-index: 50;
      display:flex; justify-content: space-between; align-items:center; gap: 12px; flex-wrap: wrap;
      padding: 12px 0;
      background: linear-gradient(180deg, rgba(255,255,255,.85), rgba(255,255,255,.55));
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(0,0,0,.08);
    }
    :host-context(.dark) .topbar{
      background: linear-gradient(180deg, rgba(18,18,18,.72), rgba(18,18,18,.35));
      border-bottom-color: rgba(255,255,255,.10);
    }
    .brand{ display:flex; gap: 10px; align-items:center; }
    .logo{
      width: 38px; height: 38px; border-radius: 14px;
      display:grid; place-items:center;
      background: linear-gradient(135deg,#7c3aed,#22c55e);
      color:#fff; font-weight: 900;
      box-shadow: 0 16px 45px rgba(0,0,0,.15);
    }
    .brandText .name{ font-weight: 900; }
    .brandText .sub{ font-size: 12px; opacity: .75; margin-top: 2px; }

    .nav{ display:flex; gap: 8px; align-items:center; }
    .nav a{
      text-decoration:none; color: inherit;
      padding: 10px 12px; border-radius: 14px;
      border: 1px solid transparent;
      background: rgba(255,255,255,.45);
    }
    :host-context(.dark) .nav a{ background: rgba(18,18,18,.25); border-color: rgba(255,255,255,.08); color:#fff; }
    .nav a.active{ border-color: rgba(124,58,237,.45); box-shadow: 0 0 0 3px rgba(124,58,237,.10); }
    .pill{ margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: rgba(0,0,0,.08); font-size: 12px; }
    :host-context(.dark) .pill{ background: rgba(255,255,255,.12); }

    .glass{
      border: 1px solid rgba(0,0,0,.08);
      border-radius: 20px;
      background: rgba(255,255,255,.75);
      backdrop-filter: blur(12px);
    }
    :host-context(.dark) .glass{
      border-color: rgba(255,255,255,.10);
      background: rgba(18,18,18,.25);
    }

    .top{ margin-top: 12px; display:flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; align-items:flex-end; }
    h1{ margin:0; font-size: 28px; }
    .sub2{ margin-top: 6px; opacity:.75; font-size: 13px; }
    .topActions{ display:flex; gap: 10px; }

    .panel{ margin-top: 14px; padding: 14px; }
    .panelRow{ display:flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; align-items:center; }
    .title{ font-weight: 900; }
    .muted{ opacity:.7; }

    .right{ display:flex; gap: 10px; flex-wrap: wrap; align-items:center; justify-content:flex-end; }
    .input{
      width: min(420px, 80vw);
      padding: 10px 12px;
      border-radius: 14px;
      border: 1px solid rgba(0,0,0,.12);
      background: rgba(255,255,255,.65);
      outline:none;
    }
    :host-context(.dark) .input{
      border-color: rgba(255,255,255,.14);
      background: rgba(18,18,18,.25);
      color:#fff;
    }

    .saved{ margin-top: 14px; }
    .savedTitle{ font-weight: 900; margin-bottom: 10px; }
    .savedGrid{ display:grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
    .savedCard{
      border: 1px solid rgba(0,0,0,.08);
      border-radius: 18px;
      padding: 12px;
      background: rgba(255,255,255,.7);
    }
    :host-context(.dark) .savedCard{
      border-color: rgba(255,255,255,.12);
      background: rgba(18,18,18,.25);
    }
    .savedName{ font-weight: 900; }
    .savedMeta{ font-size: 12px; opacity: .75; margin-top: 4px; }
    .savedBtns{ margin-top: 10px; display:flex; gap: 10px; }

    .status{ margin-top: 12px; opacity: .8; }
    .empty{ margin-top: 14px; padding: 18px; display:grid; gap: 8px; }
    .big{ font-weight: 900; font-size: 16px; }

    .tableWrap{ margin-top: 14px; overflow:hidden; }
    .table{ width: 100%; border-collapse: separate; border-spacing: 0; }

    thead th{
      position: sticky;
      top: 62px;
      z-index: 5;
      background: rgba(255,255,255,.9);
      border-bottom: 1px solid rgba(0,0,0,.08);
      padding: 0;
    }
    :host-context(.dark) thead th{
      background: rgba(18,18,18,.75);
      border-bottom-color: rgba(255,255,255,.10);
    }

    .stickyCol{
      position: sticky;
      left: 0;
      z-index: 6;
      background: rgba(255,255,255,.9);
      border-right: 1px solid rgba(0,0,0,.08);
    }
    :host-context(.dark) .stickyCol{
      background: rgba(18,18,18,.75);
      border-right-color: rgba(255,255,255,.10);
    }

    tbody td{
      border-bottom: 1px solid rgba(0,0,0,.06);
      padding: 12px 14px;
      vertical-align: top;
    }
    :host-context(.dark) tbody td{ border-bottom-color: rgba(255,255,255,.08); }

    .specHead{ padding: 14px; font-weight: 900; }
    .spec{ font-weight: 900; opacity: .9; }

    .carHead{ width: 32%; min-width: 280px; }
    .carHeader{ display:flex; gap: 12px; align-items:center; padding: 12px 14px; }
    .carImg{ width: 82px; height: 56px; border-radius: 14px; object-fit: cover; background: rgba(0,0,0,.06); }
    .carInfo{ flex: 1; min-width: 160px; }
    .carName{ font-weight: 900; }
    .carSub{ display:flex; gap: 8px; align-items:center; margin-top: 4px; }

    .pill2{
      display:inline-flex;
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 12px;
      border: 1px solid rgba(0,0,0,.12);
      background: rgba(0,0,0,.03);
    }
    :host-context(.dark) .pill2{
      border-color: rgba(255,255,255,.14);
      background: rgba(255,255,255,.06);
      color:#fff;
    }

    .x{
      border: 1px solid rgba(0,0,0,.12);
      background: rgba(255,255,255,.7);
      border-radius: 12px;
      padding: 8px 10px;
      cursor: pointer;
    }
    :host-context(.dark) .x{
      border-color: rgba(255,255,255,.14);
      background: rgba(18,18,18,.25);
      color:#fff;
    }

    .cell{ display:grid; gap: 4px; }
    .value{ font-weight: 900; }
    .mini{ font-size: 12px; opacity: .75; }

    .diffCell{ outline: 2px solid rgba(255, 173, 0, .35); outline-offset: -2px; }
    .bestCell{ background: rgba(0, 200, 120, .08); }
    .worstCell{ background: rgba(255, 80, 80, .08); }

    .extras{ display:flex; gap: 6px; flex-wrap: wrap; }
    .chip{
      border: 1px solid rgba(0,0,0,.08);
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 12px;
      background: rgba(255,255,255,.65);
      opacity: .9;
    }
    :host-context(.dark) .chip{
      border-color: rgba(255,255,255,.12);
      background: rgba(18,18,18,.25);
      color:#fff;
    }

    .btn{
      padding: 10px 12px;
      border-radius: 14px;
      border: 1px solid rgba(0,0,0,.12);
      background: rgba(255,255,255,.7);
      cursor: pointer;
      text-decoration:none;
      display:inline-flex;
      align-items:center;
      justify-content:center;
      gap: 8px;
    }
    :host-context(.dark) .btn{
      border-color: rgba(255,255,255,.14);
      background: rgba(18,18,18,.25);
      color:#fff;
    }
    .btn.primary{ background:#111; color:#fff; border-color:#111; }
    :host-context(.dark) .btn.primary{ background:#fff; color:#111; border-color:#fff; }
    .btn.ghost{ opacity: .92; }
    .btn.small{ padding: 8px 10px; border-radius: 12px; }
  `]
})
export class ComparePage {
  private api = inject(CarApiService);
  private storage = inject(ComparisonStorageService);

  loading = signal(true);

  currentIds = signal<string[]>(this.storage.loadCurrent());
  cars = signal<Car[]>([]);

  saveName = signal('');
  savedSets = signal<SavedComparisonSet[]>(this.storage.listSaved());

  rows: Array<{
    key: SpecKey;
    label: string;
    best?: boolean;
    worst?: boolean;
    mini?: (c: Car) => string;
  }> = [
    { key: 'price', label: 'Price', best: true, worst: true },
    { key: 'horsepower', label: 'Horsepower', best: true, worst: true },
    { key: 'topSpeed', label: 'Top speed', best: true, worst: true },
    { key: 'zeroTo100', label: '0–100', best: true, worst: true, mini: c => c.zeroTo100 != null ? 'seconds' : '—' },
    { key: 'torqueNm', label: 'Torque', best: true, worst: true, mini: c => c.torqueNm != null ? 'Nm' : '—' },
    { key: 'drivetrain', label: 'Drivetrain' },
    { key: 'transmission', label: 'Transmission' },
    { key: 'year', label: 'Year', best: true, worst: true },
    { key: 'type', label: 'Type' },
  ];

  private valueOf(key: SpecKey, c: Car): any {
    switch (key) {
      case 'price': return c.price;
      case 'horsepower': return c.horsepower;
      case 'topSpeed': return c.topSpeed;
      case 'zeroTo100': return c.zeroTo100 ?? null;
      case 'torqueNm': return c.torqueNm ?? null;
      case 'drivetrain': return c.drivetrain ?? '';
      case 'transmission': return c.transmission ?? '';
      case 'year': return c.year ?? null;
      case 'type': return c.type ?? '';
    }
  }

  constructor() {
    this.loadCurrentCars();
  }

  private loadCurrentCars() {
    const ids = this.storage.loadCurrent();
    this.currentIds.set(ids);

    if (ids.length === 0) {
      this.cars.set([]);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    forkJoin(ids.map(id => this.api.getCarById(id))).subscribe({
      next: (cars) => { this.cars.set(cars); this.loading.set(false); },
      error: () => { this.cars.set([]); this.loading.set(false); }
    });
  }

  setSaveName(e: Event) {
    const el = e.target as HTMLInputElement | null;
    this.saveName.set((el?.value || '').trim());
  }

  saveCurrentSet() {
    if (this.cars().length < 2) return;
    const name = this.saveName() || `Comparison ${new Date().toLocaleString()}`;
    this.storage.saveSet(name, this.storage.loadCurrent());
    this.savedSets.set(this.storage.listSaved());
    this.saveName.set('');
  }

  loadSaved(s: SavedComparisonSet) {
    this.storage.saveCurrent(s.carIds.slice(0, 3));
    this.loadCurrentCars();
  }

  deleteSaved(s: SavedComparisonSet) {
    this.storage.deleteSet(s.id);
    this.savedSets.set(this.storage.listSaved());
  }

  clearCurrent() {
    this.storage.clearCurrent();
    this.loadCurrentCars();
  }

  removeFromCurrent(id: string) {
    const ids = this.storage.loadCurrent().filter(x => x !== id);
    this.storage.saveCurrent(ids);
    this.loadCurrentCars();
  }

  format(key: SpecKey, c: Car): string {
    const v = this.valueOf(key, c);
    switch (key) {
      case 'price': return v != null ? new Intl.NumberFormat().format(v) : '—';
      case 'topSpeed': return v != null ? `${v} km/h` : '—';
      case 'zeroTo100': return v != null ? `${v} s` : '—';
      case 'torqueNm': return v != null ? `${v} Nm` : '—';
      default:
        return (v === null || v === undefined || v === '') ? '—' : String(v);
    }
  }

  isDiff(key: SpecKey): boolean {
    const arr = this.cars();
    if (arr.length < 2) return false;
    const first = this.valueOf(key, arr[0]);
    return arr.some(c => this.valueOf(key, c) !== first);
  }

  isBest(key: SpecKey, c: Car): boolean {
    if (!this.isNumericKey(key)) return false;
    const vals = this.cars().map(x => this.valueOf(key, x)).filter(v => typeof v === 'number') as number[];
    if (!vals.length) return false;

    const v = this.valueOf(key, c);
    if (typeof v !== 'number') return false;

    const best = (key === 'zeroTo100' || key === 'price') ? Math.min(...vals) : Math.max(...vals);
    return v === best;
  }

  isWorst(key: SpecKey, c: Car): boolean {
    if (!this.isNumericKey(key)) return false;
    const vals = this.cars().map(x => this.valueOf(key, x)).filter(v => typeof v === 'number') as number[];
    if (!vals.length) return false;

    const v = this.valueOf(key, c);
    if (typeof v !== 'number') return false;

    const worst = (key === 'zeroTo100' || key === 'price') ? Math.max(...vals) : Math.min(...vals);
    return v === worst;
  }

  private isNumericKey(key: SpecKey): boolean {
    return ['price','horsepower','topSpeed','zeroTo100','torqueNm','year'].includes(key);
  }

  onImgError(e: Event) {
    const img = e.target as HTMLImageElement | null;
    if (!img) return;

    if (img.dataset['fallback'] === '1') return;
    img.dataset['fallback'] = '1';

    img.src = 'https://picsum.photos/seed/fallback-car/1200/700';
  }
}
