import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs/operators';

import { CarApiService } from '../../core/api/car-api.service';
import { ComparisonStorageService } from '../../core/storage/comparison-storage.service';
import { Car } from '../../models/car.model';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
  <div class="page">

    <!-- Top bar -->
    <header class="topbar">
      <a class="back" routerLink="/catalog">← Back to Catalog</a>

      <div class="actions">
        <button
          class="btn"
          [class.primary]="inCompare()"
          (click)="toggleCompare()"
          [disabled]="!inCompare() && compareIds().length >= 3">
          {{ inCompare() ? 'Selected for compare' : 'Add to compare' }}
          <span class="pill">{{ compareIds().length }}/3</span>
        </button>

        <a class="btn ghost" routerLink="/compare">Open Compare</a>
      </div>
    </header>

    <div class="status" *ngIf="loading()">Loading…</div>

    <ng-container *ngIf="!loading() && car() as c; else notFound">

      <!-- HERO -->
      <section class="hero">
        <div class="heroMedia">
          <img
            [src]="c.imageUrl"
            [alt]="c.brand + ' ' + c.model"
            referrerpolicy="no-referrer"
            loading="lazy"
            (error)="onImgError($event)"
          />
          <div class="overlay"></div>

          <div class="heroContent">
            <div class="chips">
              <span class="chip">{{ c.type }}</span>
              <span class="chip soft">{{ c.year ?? '—' }}</span>
              <span class="chip price">{{ formatMoney(c.price) }}</span>
            </div>

            <h1>{{ c.brand }} {{ c.model }}</h1>
            <p class="desc" *ngIf="c.description; else fallbackDesc">
              {{ c.description }}
            </p>
            <ng-template #fallbackDesc>
              <p class="desc">
                High-level overview with full specifications and extras.
              </p>
            </ng-template>

            <div class="heroButtons">
              <button
                class="btn big"
                [class.primary]="!inCompare()"
                (click)="toggleCompare()"
                [disabled]="!inCompare() && compareIds().length >= 3">
                {{ inCompare() ? 'Remove from compare' : 'Add to compare' }}
              </button>
              <a class="btn big ghost" routerLink="/catalog">Browse more cars</a>
            </div>
          </div>
        </div>
      </section>

      <!-- CONTENT -->
      <section class="content">
        <div class="grid">

          <!-- Specs card -->
          <article class="card">
            <div class="cardTitle">Performance</div>

            <div class="specGrid">
              <div class="spec">
                <div class="k">Horsepower</div>
                <div class="v">{{ c.horsepower }}</div>
              </div>
              <div class="spec">
                <div class="k">Top speed</div>
                <div class="v">{{ c.topSpeed }} <span class="u">km/h</span></div>
              </div>
              <div class="spec">
                <div class="k">0–100</div>
                <div class="v">{{ c.zeroTo100 ?? '—' }} <span class="u" *ngIf="c.zeroTo100 != null">s</span></div>
              </div>
              <div class="spec">
                <div class="k">Torque</div>
                <div class="v">{{ c.torqueNm ?? '—' }} <span class="u" *ngIf="c.torqueNm != null">Nm</span></div>
              </div>
            </div>
          </article>

          <!-- Drivetrain card -->
          <article class="card">
            <div class="cardTitle">Drivetrain</div>

            <div class="rows">
              <div class="row">
                <div class="k">Type</div>
                <div class="v">{{ c.type }}</div>
              </div>
              <div class="row">
                <div class="k">Drivetrain</div>
                <div class="v">{{ c.drivetrain ?? '—' }}</div>
              </div>
              <div class="row">
                <div class="k">Transmission</div>
                <div class="v">{{ c.transmission ?? '—' }}</div>
              </div>
              <div class="row">
                <div class="k">Year</div>
                <div class="v">{{ c.year ?? '—' }}</div>
              </div>
              <div class="row">
                <div class="k">Price</div>
                <div class="v strong">{{ formatMoney(c.price) }}</div>
              </div>
            </div>
          </article>

          <!-- Extras card -->
          <article class="card wide">
            <div class="cardTitle">Extras</div>

            <div class="extras" *ngIf="c.extras.length; else noExtras">
              <span class="tag" *ngFor="let ex of c.extras">{{ ex }}</span>
            </div>

            <ng-template #noExtras>
              <div class="muted">No extras listed.</div>
            </ng-template>
          </article>

        </div>
      </section>

    </ng-container>

    <ng-template #notFound>
      <section class="empty">
        <h2>Car not found</h2>
        <p>That car ID does not exist on the server.</p>
        <a class="btn primary" routerLink="/catalog">Go to catalog</a>
      </section>
    </ng-template>

  </div>
  `,
  styles: [`
    .page{max-width:1240px;margin:0 auto;padding:14px 18px 28px;}

    /* top bar */
    .topbar{
      position: sticky; top:0; z-index:50;
      display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;
      padding:12px 0;
      background: linear-gradient(180deg, rgba(255,255,255,.85), rgba(255,255,255,.55));
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(0,0,0,.08);
    }
    :host-context(.dark) .topbar{
      background: linear-gradient(180deg, rgba(18,18,18,.72), rgba(18,18,18,.35));
      border-bottom-color: rgba(255,255,255,.10);
    }
    .back{text-decoration:none;color:inherit;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.45);border:1px solid rgba(0,0,0,.08)}
    :host-context(.dark) .back{background:rgba(18,18,18,.25);border-color:rgba(255,255,255,.10);color:#fff}
    .actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
    .pill{margin-left:8px;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.08);font-size:12px}
    :host-context(.dark) .pill{background:rgba(255,255,255,.12)}

    /* buttons */
    .btn{
      cursor:pointer;
      padding:10px 12px;
      border-radius:14px;
      border:1px solid rgba(0,0,0,.12);
      background:rgba(255,255,255,.7);
      display:inline-flex;align-items:center;justify-content:center;gap:8px;
      text-decoration:none;color:inherit;
    }
    :host-context(.dark) .btn{border-color:rgba(255,255,255,.14);background:rgba(18,18,18,.25);color:#fff}
    .btn.primary{background:#111;color:#fff;border-color:#111}
    :host-context(.dark) .btn.primary{background:#fff;color:#111;border-color:#fff}
    .btn.ghost{opacity:.92}
    .btn.big{padding:12px 14px;border-radius:16px}

    .status{margin-top:12px;opacity:.8}

    /* hero */
    .hero{margin-top:14px}
    .heroMedia{
      position:relative;
      border-radius:22px;
      overflow:hidden;
      border:1px solid rgba(0,0,0,.10);
      background:rgba(0,0,0,.04);
      box-shadow:0 20px 60px rgba(0,0,0,.10);
    }
    :host-context(.dark) .heroMedia{border-color:rgba(255,255,255,.12);box-shadow:0 20px 60px rgba(0,0,0,.40)}
    .heroMedia img{width:100%;height:420px;object-fit:cover;display:block}
    .overlay{
      position:absolute;inset:0;
      background: linear-gradient(90deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,.20) 45%, rgba(0,0,0,.05) 100%);
    }
    .heroContent{
      position:absolute;left:0;top:0;bottom:0;
      width:min(620px, 92%);
      padding:20px 20px 18px;
      color:#fff;
      display:flex;flex-direction:column;justify-content:flex-end;gap:12px;
    }
    .chips{display:flex;gap:8px;flex-wrap:wrap}
    .chip{
      padding:6px 10px;border-radius:999px;
      border:1px solid rgba(255,255,255,.22);
      background:rgba(0,0,0,.35);
      font-size:12px;
      backdrop-filter: blur(6px);
    }
    .chip.soft{background:rgba(255,255,255,.18)}
    .chip.price{background:linear-gradient(135deg, rgba(124,58,237,.85), rgba(34,197,94,.75));border-color:rgba(255,255,255,.18);font-weight:900}
    h1{margin:0;font-size:34px;line-height:1.1;font-weight:900}
    .desc{margin:0;opacity:.92;font-size:14px;max-width:56ch}
    .heroButtons{display:flex;gap:10px;flex-wrap:wrap;margin-top:4px}

    /* content grid */
    .content{margin-top:14px}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
    .card{
      border-radius:20px;
      border:1px solid rgba(0,0,0,.08);
      background:rgba(255,255,255,.75);
      backdrop-filter: blur(12px);
      padding:14px;
    }
    :host-context(.dark) .card{border-color:rgba(255,255,255,.10);background:rgba(18,18,18,.25);color:#fff}
    .card.wide{grid-column:1 / -1}
    .cardTitle{font-weight:900;margin-bottom:10px}

    .specGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .spec{
      border-radius:16px;
      border:1px solid rgba(0,0,0,.06);
      background:rgba(0,0,0,.02);
      padding:12px;
    }
    :host-context(.dark) .spec{border-color:rgba(255,255,255,.10);background:rgba(255,255,255,.04)}
    .k{font-size:12px;opacity:.72}
    .v{font-size:20px;font-weight:900;margin-top:2px}
    .u{font-size:12px;opacity:.75;margin-left:6px}

    .rows{display:grid;gap:10px}
    .row{
      display:flex;justify-content:space-between;gap:12px;align-items:center;
      padding:10px 12px;border-radius:16px;
      border:1px solid rgba(0,0,0,.06);
      background:rgba(0,0,0,.02);
    }
    :host-context(.dark) .row{border-color:rgba(255,255,255,.10);background:rgba(255,255,255,.04)}
    .strong{font-weight:900}

    .extras{display:flex;gap:8px;flex-wrap:wrap}
    .tag{
      padding:7px 10px;border-radius:999px;
      border:1px solid rgba(0,0,0,.10);
      background:rgba(255,255,255,.65);
      font-size:12px;
    }
    :host-context(.dark) .tag{border-color:rgba(255,255,255,.14);background:rgba(18,18,18,.25);color:#fff}
    .muted{opacity:.75}

    .empty{
      margin-top:14px;
      padding:18px;
      border-radius:20px;
      border:1px solid rgba(0,0,0,.08);
      background:rgba(255,255,255,.75);
    }
    :host-context(.dark) .empty{border-color:rgba(255,255,255,.10);background:rgba(18,18,18,.25);color:#fff}

    @media (max-width: 980px){
      .heroMedia img{height:360px}
      .grid{grid-template-columns:1fr}
      .card.wide{grid-column:auto}
    }
  `]
})
export class CarDetailsPage {
  private api = inject(CarApiService);
  private storage = inject(ComparisonStorageService);
  private route = inject(ActivatedRoute);

  loading = signal(true);
  car = signal<Car | null>(null);

  compareIds = signal<string[]>(this.storage.loadCurrent());

  inCompare = computed(() => {
    const c = this.car();
    if (!c) return false;
    return this.compareIds().includes(String(c.id));
  });

  constructor() {
    this.route.paramMap.pipe(
      switchMap(pm => {
        const id = pm.get('id') ?? '';
        this.loading.set(true);
        return this.api.getCarById(id);
      })
    ).subscribe({
      next: (c) => { this.car.set(c); this.loading.set(false); },
      error: () => { this.car.set(null); this.loading.set(false); }
    });
  }

  toggleCompare() {
    const c = this.car();
    if (!c) return;

    const id = String(c.id);
    const ids = [...this.compareIds()];
    const idx = ids.indexOf(id);

    if (idx >= 0) {
      ids.splice(idx, 1);
    } else {
      if (ids.length >= 3) return;
      ids.push(id);
    }

    this.compareIds.set(ids);
    this.storage.saveCurrent(ids);
  }

  formatMoney(n: any) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '—';
    return '$' + v.toLocaleString();
  }

  onImgError(e: Event) {
    const img = e.target as HTMLImageElement | null;
    if (!img) return;
    if (img.dataset['fallback'] === '1') return;
    img.dataset['fallback'] = '1';
    img.src = 'https://picsum.photos/seed/car-details-fallback/1400/800';
  }
}
