import { Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { CarApiService } from '../../core/api/car-api.service';
import { ComparisonStorageService } from '../../core/storage/comparison-storage.service';
import { Car } from '../../models/car.model';

type SortKey =
  | 'brandAsc'
  | 'priceAsc' | 'priceDesc'
  | 'hpAsc' | 'hpDesc'
  | 'speedAsc' | 'speedDesc'
  | 'zeroAsc' | 'zeroDesc'
  | 'yearDesc' | 'yearAsc';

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
          <div class="sub">Catalog • Compare up to 3 • localStorage</div>
        </div>
      </div>

      <nav class="nav">
        <a routerLink="/catalog" routerLinkActive="active">Catalog</a>
        <a routerLink="/compare" routerLinkActive="active">
          Compare <span class="pill">{{ compareIds().length }}</span>
        </a>
        <a routerLink="/add" routerLinkActive="active">Add car</a>
      </nav>
    </header>

    <!-- HERO -->
    <section class="hero glass">
      <div class="heroLeft">
        <div class="badge">External API (json-server) + advanced UI</div>
        <h1>Explore cars, filter fast, compare smart.</h1>
        <p>Search by brand/model/extras, filter by type/horsepower range, and compare 2–3 cars side-by-side.</p>

        <div class="quick">
          <button class="chip" (click)="quickType('SUV')">SUV</button>
          <button class="chip" (click)="quickType('Sedan')">Sedan</button>
          <button class="chip" (click)="quickType('Hatchback')">Hatchback</button>
          <button class="chip" (click)="quickType('Sport')">Sport</button>
          <button class="chip ghost" (click)="reset()">Reset</button>
        </div>
      </div>

      <div class="heroRight">
        <div class="stat">
          <div class="k">Cars loaded</div>
          <div class="v">{{ cars().length }}</div>
        </div>
        <div class="stat">
          <div class="k">Selected</div>
          <div class="v">{{ compareIds().length }}/3</div>
        </div>
        <a class="btn primary" routerLink="/compare">Open Compare</a>
        <a class="btn ghost" routerLink="/add">+ Add Car</a>
      </div>
    </section>

    <!-- FILTER BAR -->
    <section class="panel glass">
      <div class="panelTop">
        <div>
          <h2>Catalog</h2>
          <div class="sub2">Beautiful cards • sorting • list/grid view • safe image fallback</div>
        </div>

        <div class="tools">
          <select class="select" [value]="sortKey()" (change)="onSort($event)">
            <option value="brandAsc">Brand A→Z</option>
            <option value="priceAsc">Price ↑</option>
            <option value="priceDesc">Price ↓</option>
            <option value="hpAsc">Horsepower ↑</option>
            <option value="hpDesc">Horsepower ↓</option>
            <option value="speedAsc">Top speed ↑</option>
            <option value="speedDesc">Top speed ↓</option>
            <option value="zeroAsc">0–100 (fastest)</option>
            <option value="zeroDesc">0–100 (slowest)</option>
            <option value="yearDesc">Year ↓</option>
            <option value="yearAsc">Year ↑</option>
          </select>

          <button class="toggle" (click)="view.set(view() === 'grid' ? 'list' : 'grid')">
            {{ view() === 'grid' ? 'Grid' : 'List' }}
          </button>

          <button class="toggle" (click)="reload()">Refresh</button>
        </div>
      </div>

      <div class="filters">
        <div class="field">
          <label>Search</label>
          <input [value]="q()" (input)="setText($event, 'q')" placeholder="BMW, Tesla, turbo, AWD…" />
        </div>

        <div class="field">
          <label>Brand</label>
          <input [value]="brand()" (input)="setText($event, 'brand')" placeholder="BMW" />
        </div>

        <div class="field">
          <label>Type</label>
          <input [value]="type()" (input)="setText($event, 'type')" placeholder="SUV" />
        </div>

        <div class="field">
          <label>HP min</label>
          <input type="number" [value]="hpMin() ?? ''" (input)="hpMin.set(toNum($event))" placeholder="150" />
        </div>

        <div class="field">
          <label>HP max</label>
          <input type="number" [value]="hpMax() ?? ''" (input)="hpMax.set(toNum($event))" placeholder="650" />
        </div>

        <div class="actions">
          <button class="btn primary" (click)="reload()">Apply</button>
          <button class="btn ghost" (click)="reset()">Clear</button>
        </div>
      </div>
    </section>

    <div class="status" *ngIf="loading()">Loading cars from server…</div>
    <div class="status" *ngIf="!loading() && filteredAndSorted().length === 0">No cars found.</div>

    <!-- GRID -->
    <section class="grid" *ngIf="view() === 'grid'">
      <article class="card glass2" *ngFor="let car of filteredAndSorted()">
        <div class="imgWrap">
          <img
            [src]="car.imageUrl"
            [alt]="car.brand + ' ' + car.model"
            loading="lazy"
            referrerpolicy="no-referrer"
            (error)="onImgError($event)"
          />
          <div class="imgBadges">
            <span class="pill2">{{ car.type }}</span>
            <span class="pill2 soft">{{ car.year ?? '—' }}</span>
          </div>
          <div class="price">{{ car.price | number }}</div>
        </div>

        <div class="body">
          <div class="titleRow">
            <a class="title" [routerLink]="['/cars', car.id]">{{ car.brand }} {{ car.model }}</a>
          </div>

          <div class="specs">
            <div><span class="k">HP</span><span class="v">{{ car.horsepower }}</span></div>
            <div><span class="k">Top</span><span class="v">{{ car.topSpeed }} km/h</span></div>
            <div><span class="k">0–100</span><span class="v">{{ car.zeroTo100 ?? '—' }}</span></div>
          </div>

          <div class="chips" *ngIf="car.extras.length">
            <button class="chip2" *ngFor="let ex of car.extras.slice(0,4)" (click)="addTag(ex)">{{ ex }}</button>
          </div>

          <div class="row">
            <button
              class="btn"
              [class.primary]="isInCompare(car.id)"
              (click)="toggleCompare(car.id)"
              [disabled]="!isInCompare(car.id) && compareIds().length >= 3">
              {{ isInCompare(car.id) ? 'Selected' : 'Add to compare' }}
            </button>

            <a class="btn ghost" [routerLink]="['/cars', car.id]">Details</a>
          </div>

          <div class="hint" *ngIf="!isInCompare(car.id) && compareIds().length >= 3">
            Max 3 selected. Remove one to add another.
          </div>
        </div>
      </article>
    </section>

    <!-- LIST -->
    <section class="list" *ngIf="view() === 'list'">
      <div class="listRow glass2" *ngFor="let car of filteredAndSorted()">
        <img
          class="thumb"
          [src]="car.imageUrl"
          [alt]="car.brand + ' ' + car.model"
          loading="lazy"
          referrerpolicy="no-referrer"
          (error)="onImgError($event)"
        />

        <div class="info">
          <div class="top">
            <a class="title" [routerLink]="['/cars', car.id]">{{ car.brand }} {{ car.model }}</a>
            <span class="pill2 small">{{ car.type }}</span>
            <span class="muted">•</span>
            <span class="muted">{{ car.year ?? '—' }}</span>
          </div>

          <div class="muted2">
            Price: {{ car.price | number }} • HP: {{ car.horsepower }} • Top: {{ car.topSpeed }} km/h • 0–100: {{ car.zeroTo100 ?? '—' }}
          </div>

          <div class="chips" *ngIf="car.extras.length">
            <button class="chip2" *ngFor="let ex of car.extras.slice(0,5)" (click)="addTag(ex)">{{ ex }}</button>
          </div>
        </div>

        <div class="buttons">
          <button class="btn small"
            [class.primary]="isInCompare(car.id)"
            (click)="toggleCompare(car.id)"
            [disabled]="!isInCompare(car.id) && compareIds().length >= 3">
            {{ isInCompare(car.id) ? 'Selected' : 'Compare' }}
          </button>
          <a class="btn small ghost" [routerLink]="['/cars', car.id]">Details</a>
        </div>
      </div>
    </section>

    <!-- bottom bar -->
    <div class="compareBar" *ngIf="compareIds().length">
      <div class="barInner glass3">
        <div>
          <div class="barTitle">Compare selection</div>
          <div class="barSub">{{ compareIds().length }} selected (max 3)</div>
        </div>
        <div class="barRight">
          <button class="btn ghost" (click)="clearCompare()">Clear</button>
          <a class="btn primary" routerLink="/compare">Compare now</a>
        </div>
      </div>
    </div>
  </div>
  `,
  styles: [`
    .page{ max-width:1240px; margin:0 auto; padding: 14px 18px 90px; }
    .topbar{
      position: sticky; top: 0; z-index: 50;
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
    .glass2{
      border: 1px solid rgba(0,0,0,.08);
      border-radius: 20px;
      background: rgba(255,255,255,.78);
      backdrop-filter: blur(10px);
    }
    :host-context(.dark) .glass2{
      border-color: rgba(255,255,255,.10);
      background: rgba(18,18,18,.25);
    }
    .glass3{
      border: 1px solid rgba(0,0,0,.12);
      border-radius: 18px;
      background: rgba(255,255,255,.85);
      backdrop-filter: blur(14px);
    }
    :host-context(.dark) .glass3{
      border-color: rgba(255,255,255,.14);
      background: rgba(18,18,18,.55);
    }

    .hero{ margin-top: 12px; padding: 16px; display:flex; gap: 14px; justify-content: space-between; flex-wrap: wrap; }
    .badge{ display:inline-block; padding: 6px 10px; border-radius: 999px; border: 1px solid rgba(0,0,0,.08); background: rgba(255,255,255,.55); font-size: 12px; opacity: .9; }
    :host-context(.dark) .badge{ border-color: rgba(255,255,255,.12); background: rgba(18,18,18,.25); color:#fff; }
    h1{ margin: 10px 0 6px; font-size: 30px; }
    p{ margin:0; opacity: .8; }
    .quick{ margin-top: 12px; display:flex; gap: 8px; flex-wrap: wrap; }
    .chip{ padding: 8px 10px; border-radius: 999px; border: 1px solid rgba(0,0,0,.12); background: rgba(255,255,255,.55); cursor:pointer; }
    :host-context(.dark) .chip{ border-color: rgba(255,255,255,.14); background: rgba(18,18,18,.25); color:#fff; }
    .chip.ghost{ opacity: .85; }

    .heroRight{ display:flex; flex-direction: column; gap: 10px; min-width: 240px; }
    .stat{ padding: 10px 12px; border-radius: 16px; border: 1px solid rgba(0,0,0,.08); background: rgba(255,255,255,.6); }
    :host-context(.dark) .stat{ border-color: rgba(255,255,255,.10); background: rgba(18,18,18,.25); color:#fff; }
    .stat .k{ font-size: 12px; opacity: .75; }
    .stat .v{ font-size: 20px; font-weight: 900; margin-top: 4px; }

    .panel{ margin-top: 14px; padding: 14px; }
    .panelTop{ display:flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; align-items:center; }
    h2{ margin:0; }
    .sub2{ font-size: 13px; opacity: .75; margin-top: 4px; }
    .tools{ display:flex; gap: 10px; align-items:center; flex-wrap: wrap; }
    .select,.toggle{
      padding: 10px 12px; border-radius: 12px;
      border: 1px solid rgba(0,0,0,.12);
      background: rgba(255,255,255,.6);
    }
    :host-context(.dark) .select,:host-context(.dark) .toggle{
      border-color: rgba(255,255,255,.14);
      background: rgba(18,18,18,.25);
      color:#fff;
    }
    .toggle{ cursor:pointer; }

    .filters{
      margin-top: 12px;
      display:grid;
      grid-template-columns: repeat(6, minmax(140px, 1fr));
      gap: 10px;
      align-items:end;
    }
    .field label{ display:block; font-size: 12px; opacity: .75; margin-bottom: 6px; }
    .field input{
      width: 100%;
      padding: 10px 12px;
      border-radius: 14px;
      border: 1px solid rgba(0,0,0,.12);
      background: rgba(255,255,255,.65);
      outline:none;
    }
    :host-context(.dark) .field input{
      border-color: rgba(255,255,255,.14);
      background: rgba(18,18,18,.25);
      color:#fff;
    }
    .actions{ display:flex; gap: 10px; justify-content:flex-end; }

    .status{ margin: 12px 2px; opacity: .8; }

    .grid{ margin-top: 14px; display:grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 14px; }
    .card{ overflow:hidden; transition: transform .12s ease, box-shadow .12s ease; }
    .card:hover{ transform: translateY(-2px); box-shadow: 0 14px 40px rgba(0,0,0,.10); }
    :host-context(.dark) .card:hover{ box-shadow: 0 14px 40px rgba(0,0,0,.35); }

    .imgWrap{ position:relative; height: 180px; background: rgba(0,0,0,.06); }
    .imgWrap img{ width:100%; height:100%; object-fit: cover; display:block; }
    .imgBadges{ position:absolute; top: 10px; left: 10px; display:flex; gap: 8px; }
    .pill2{
      padding: 6px 10px; border-radius: 999px; font-size: 12px;
      color:#fff; background: rgba(0,0,0,.45); border: 1px solid rgba(255,255,255,.20);
      backdrop-filter: blur(6px);
    }
    .pill2.soft{ background: rgba(255,255,255,.22); }
    .pill2.small{ padding: 5px 10px; background: rgba(0,0,0,.08); color: inherit; border-color: transparent; }
    :host-context(.dark) .pill2.small{ background: rgba(255,255,255,.10); color:#fff; }
    .price{
      position:absolute; top: 10px; right: 10px;
      font-weight: 900; color:#fff;
      padding: 6px 10px; border-radius: 999px;
      background: linear-gradient(135deg, rgba(124,58,237,.85), rgba(34,197,94,.75));
      border: 1px solid rgba(255,255,255,.18);
    }

    .body{ padding: 12px; }
    .title{ font-weight: 900; text-decoration:none; color: inherit; }
    .specs{
      margin-top: 10px;
      display:grid;
      grid-template-columns: repeat(3,1fr);
      gap: 8px;
      border-radius: 16px;
      padding: 10px;
      border: 1px solid rgba(0,0,0,.06);
      background: rgba(0,0,0,.02);
    }
    :host-context(.dark) .specs{ border-color: rgba(255,255,255,.10); background: rgba(255,255,255,.04); }
    .k{ display:block; font-size: 12px; opacity: .72; }
    .v{ font-weight: 900; }

    .chips{ margin-top: 10px; display:flex; gap: 6px; flex-wrap: wrap; }
    .chip2{
      cursor:pointer;
      border: 1px solid rgba(0,0,0,.08);
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 12px;
      background: rgba(255,255,255,.6);
      opacity: .9;
    }
    :host-context(.dark) .chip2{ border-color: rgba(255,255,255,.12); background: rgba(18,18,18,.25); color:#fff; }

    .row{ margin-top: 12px; display:flex; gap: 10px; }
    .btn{
      width: 100%;
      padding: 10px 12px;
      border-radius: 14px;
      border: 1px solid rgba(0,0,0,.12);
      background: rgba(255,255,255,.7);
      cursor:pointer;
      text-decoration:none;
      display:flex; justify-content:center; align-items:center;
      gap: 8px;
    }
    :host-context(.dark) .btn{ border-color: rgba(255,255,255,.14); background: rgba(18,18,18,.25); color:#fff; }
    .btn.primary{ background:#111; color:#fff; border-color:#111; }
    :host-context(.dark) .btn.primary{ background:#fff; color:#111; border-color:#fff; }
    .btn.ghost{ opacity: .92; }
    .btn:disabled{ opacity:.55; cursor:not-allowed; }

    /* list */
    .list{ margin-top: 14px; display:grid; gap: 10px; }
    .listRow{ display:flex; gap: 12px; align-items:center; flex-wrap: wrap; padding: 12px; }
    .thumb{ width: 170px; height: 110px; border-radius: 16px; object-fit: cover; background: rgba(0,0,0,.06); }
    .info{ flex:1; min-width: 220px; }
    .top{ display:flex; gap: 10px; align-items:center; flex-wrap: wrap; }
    .muted{ opacity:.6; }
    .muted2{ opacity:.8; margin-top: 6px; }
    .buttons{ display:flex; gap: 10px; align-items:center; }
    .btn.small{ width:auto; padding: 10px 12px; border-radius: 14px; }

    /* compare bar */
    .compareBar{ position: fixed; left:0; right:0; bottom:0; padding: 12px; z-index: 80; }
    .barInner{ max-width:1240px; margin:0 auto; padding: 12px 14px; display:flex; justify-content: space-between; align-items:center; gap: 12px; }
    .barTitle{ font-weight: 900; }
    .barSub{ font-size: 12px; opacity: .75; margin-top: 2px; }
    .barRight{ display:flex; gap: 10px; }

    .hint{ margin-top: 8px; font-size: 12px; opacity: .75; }

    @media (max-width: 1020px){
      .filters{ grid-template-columns: repeat(2, minmax(140px, 1fr)); }
      .actions{ justify-content: stretch; }
    }
  `]
})
export class CatalogPage {
  private api = inject(CarApiService);
  private storage = inject(ComparisonStorageService);

  cars = signal<Car[]>([]);
  loading = signal(false);

  q = signal('');
  brand = signal('');
  type = signal('');
  hpMin = signal<number | null>(null);
  hpMax = signal<number | null>(null);

  sortKey = signal<SortKey>('brandAsc');
  view = signal<'grid'|'list'>('grid');

  compareIds = signal<string[]>(this.storage.loadCurrent());

  filteredAndSorted = computed(() => {
    const q = this.q().toLowerCase().trim();
    const b = this.brand().toLowerCase().trim();
    const t = this.type().toLowerCase().trim();
    const min = this.hpMin() ?? -Infinity;
    const max = this.hpMax() ?? Infinity;

    let list = this.cars().filter(c => {
      const hay = `${c.brand} ${c.model} ${c.type} ${c.year ?? ''} ${(c.extras ?? []).join(' ')}`.toLowerCase();
      const okQ = !q || hay.includes(q);
      const okB = !b || c.brand.toLowerCase().includes(b);
      const okT = !t || c.type.toLowerCase().includes(t);
      const okHP = (c.horsepower ?? 0) >= min && (c.horsepower ?? 0) <= max;
      return okQ && okB && okT && okHP;
    });

    const key = this.sortKey();
    const num = (v: any) => (typeof v === 'number' && Number.isFinite(v)) ? v : 0;

    list = [...list].sort((a, b2) => {
      switch (key) {
        case 'brandAsc': return `${a.brand} ${a.model}`.localeCompare(`${b2.brand} ${b2.model}`);
        case 'priceAsc': return num(a.price) - num(b2.price);
        case 'priceDesc': return num(b2.price) - num(a.price);
        case 'hpAsc': return num(a.horsepower) - num(b2.horsepower);
        case 'hpDesc': return num(b2.horsepower) - num(a.horsepower);
        case 'speedAsc': return num(a.topSpeed) - num(b2.topSpeed);
        case 'speedDesc': return num(b2.topSpeed) - num(a.topSpeed);
        case 'zeroAsc': return num(a.zeroTo100) - num(b2.zeroTo100);
        case 'zeroDesc': return num(b2.zeroTo100) - num(a.zeroTo100);
        case 'yearAsc': return num(a.year) - num(b2.year);
        case 'yearDesc': return num(b2.year) - num(a.year);
      }
    });

    return list;
  });

  constructor() {
    effect(() => this.storage.saveCurrent(this.compareIds()));
    this.reload();
  }

  setText(e: Event, key: 'q'|'brand'|'type') {
    const el = e.target as HTMLInputElement | null;
    const val = (el?.value || '').trim();
    if (key === 'q') this.q.set(val);
    if (key === 'brand') this.brand.set(val);
    if (key === 'type') this.type.set(val);
  }

  toNum(e: Event): number | null {
    const el = e.target as HTMLInputElement | null;
    const raw = (el?.value || '').trim();
    if (!raw) return null;
    const v = Number(raw);
    return Number.isFinite(v) ? v : null;
  }

  onSort(e: Event) {
    const v = (e.target as HTMLSelectElement | null)?.value as SortKey | undefined;
    if (v) this.sortKey.set(v);
  }

  quickType(t: string) {
    this.type.set(t);
  }

  addTag(tag: string) {
    const cur = this.q().trim();
    this.q.set(cur ? `${cur} ${tag}` : tag);
  }

  reload() {
    this.loading.set(true);
    this.api.getCars().subscribe({
      next: (cars) => { this.cars.set(cars || []); this.loading.set(false); },
      error: () => { this.cars.set([]); this.loading.set(false); }
    });
  }

  reset() {
    this.q.set('');
    this.brand.set('');
    this.type.set('');
    this.hpMin.set(null);
    this.hpMax.set(null);
    this.sortKey.set('brandAsc');
  }

  toggleCompare(id: string) {
    const ids = [...this.compareIds()];
    const idx = ids.indexOf(id);

    if (idx >= 0) {
      ids.splice(idx, 1);
      this.compareIds.set(ids);
      return;
    }
    if (ids.length >= 3) return;
    ids.push(id);
    this.compareIds.set(ids);
  }

  clearCompare() {
    this.compareIds.set([]);
    this.storage.clearCurrent();
  }

  isInCompare(id: string) {
    return this.compareIds().includes(id);
  }

  // ✅ image fallback (prevents broken images)
  onImgError(e: Event) {
    const img = e.target as HTMLImageElement | null;
    if (!img) return;

    if (img.dataset['fallback'] === '1') return;
    img.dataset['fallback'] = '1';

    // car-ish fallback that always loads
    img.src = 'https://picsum.photos/seed/fallback-car/1200/700';
  }
}
