import { CommonModule } from '@angular/common';
import { Component, inject, signal, computed } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';

import { Car, CarType } from '../../models/car.model';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
  <div class="page">

    <header class="topbar">
      <a class="back" routerLink="/catalog">← Back</a>
      <div class="title">
        <h1>Add Car</h1>
        <p>Create a new car entry (json-server).</p>
      </div>
      <div class="right">
        <a class="btn ghost" routerLink="/catalog">Catalog</a>
        <a class="btn ghost" routerLink="/compare">Compare</a>
      </div>
    </header>

    <section class="layout">
      <!-- FORM -->
      <div class="card form">
        <div class="cardHead">
          <div>
            <div class="labelTop">Car information</div>
            <div class="muted">Professional form with live preview.</div>
          </div>
          <button class="btn ghost" (click)="fillDemo()">Use demo</button>
        </div>

        <div class="grid">
          <div class="field">
            <label>Brand *</label>
            <input [value]="brand()" (input)="brand.set(getText($event))" placeholder="BMW" />
          </div>

          <div class="field">
            <label>Model *</label>
            <input [value]="model()" (input)="model.set(getText($event))" placeholder="M3" />
          </div>

          <div class="field">
            <label>Type *</label>
            <select [value]="type()" (change)="setTypeFromEvent($event)">
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="Coupe">Coupe</option>
              <option value="Sport">Sport</option>
              <option value="Hatchback">Hatchback</option>
              <option value="Wagon">Wagon</option>
              <option value="Truck">Truck</option>
            </select>
          </div>

          <div class="field">
            <label>Year</label>
            <input type="number" [value]="year() ?? ''" (input)="year.set(getNumOrUndef($event))" placeholder="2022" />
          </div>

          <div class="field">
            <label>Price (USD) *</label>
            <input type="number" [value]="price()" (input)="price.set(getNum($event))" min="0" placeholder="75000" />
            <div class="hint">Preview: <b>{{ formatMoney(price()) }}</b></div>
          </div>

          <div class="field">
            <label>Horsepower *</label>
            <input type="number" [value]="horsepower()" (input)="horsepower.set(getNum($event))" min="0" placeholder="510" />
          </div>

          <div class="field">
            <label>Top speed (km/h) *</label>
            <input type="number" [value]="topSpeed()" (input)="topSpeed.set(getNum($event))" min="0" placeholder="290" />
          </div>

          <div class="field">
            <label>0–100 (seconds)</label>
            <input type="number" step="0.1" [value]="zeroTo100() ?? ''" (input)="zeroTo100.set(getNumOrUndef($event))" min="0" placeholder="3.9" />
          </div>

          <div class="field">
            <label>Torque (Nm)</label>
            <input type="number" [value]="torqueNm() ?? ''" (input)="torqueNm.set(getNumOrUndef($event))" min="0" placeholder="650" />
          </div>

          <div class="field">
            <label>Drivetrain</label>
            <select [value]="drivetrain()" (change)="drivetrain.set(getSelect($event))">
              <option value="">—</option>
              <option value="FWD">FWD</option>
              <option value="RWD">RWD</option>
              <option value="AWD">AWD</option>
              <option value="4WD">4WD</option>
            </select>
          </div>

          <div class="field">
            <label>Transmission</label>
            <select [value]="transmission()" (change)="transmission.set(getSelect($event))">
              <option value="">—</option>
              <option value="Manual">Manual</option>
              <option value="Automatic">Automatic</option>
              <option value="DCT">DCT</option>
              <option value="CVT">CVT</option>
            </select>
          </div>

          <div class="field wide">
            <label>Image URL *</label>
            <input [value]="imageUrl()" (input)="imageUrl.set(getText($event))"
                   placeholder="https://images.unsplash.com/..." />
            <div class="hint">Tip: open the URL in Chrome first.</div>
          </div>

          <div class="field wide">
            <label>Description</label>
            <textarea rows="3" [value]="description()" (input)="description.set(getText($event))"
                      placeholder="Short description for the details page..."></textarea>
          </div>

          <div class="field wide">
            <label>Extras (comma separated)</label>
            <input [value]="extrasRaw()" (input)="extrasRaw.set(getText($event))"
                   placeholder="CarPlay, AWD, Heated Seats" />
            <div class="chips" *ngIf="extras().length">
              <span class="chip" *ngFor="let x of extras()">{{ x }}</span>
            </div>
          </div>
        </div>

        <div class="footerRow">
          <div class="error" *ngIf="errorMsg()">{{ errorMsg() }}</div>

          <div class="btnRow">
            <button class="btn ghost" (click)="reset()">Reset</button>
            <button class="btn primary" (click)="save()" [disabled]="!isValid() || saving()">
              {{ saving() ? 'Saving…' : 'Save car' }}
            </button>
          </div>
        </div>
      </div>

      <!-- PREVIEW -->
      <div class="card preview">
        <div class="cardHead">
          <div>
            <div class="labelTop">Live preview</div>
            <div class="muted">How it will look in the catalog.</div>
          </div>
          <span class="pill">{{ type() }}</span>
        </div>

        <div class="previewCard">
          <div class="media">
            <img [src]="imageUrl() || fallbackUrl"
                 referrerpolicy="no-referrer"
                 (error)="onImgError($event)" />
            <div class="priceTag">{{ formatMoney(price()) }}</div>
          </div>

          <div class="pBody">
            <div class="pTitle">{{ brand() || 'Brand' }} {{ model() || 'Model' }}</div>
            <div class="pSub">{{ year() ?? '—' }} • {{ drivetrain() || '—' }} • {{ transmission() || '—' }}</div>

            <div class="stats">
              <div class="stat"><div class="k">HP</div><div class="v">{{ horsepower() || '—' }}</div></div>
              <div class="stat"><div class="k">Top</div><div class="v">{{ topSpeed() || '—' }} <span class="u">km/h</span></div></div>
              <div class="stat"><div class="k">0–100</div><div class="v">{{ zeroTo100() ?? '—' }} <span class="u" *ngIf="zeroTo100() != null">s</span></div></div>
            </div>

            <div class="chips" *ngIf="extras().length">
              <span class="chip" *ngFor="let x of extras().slice(0, 8)">{{ x }}</span>
              <span class="muted" *ngIf="extras().length > 8">+{{ extras().length - 8 }} more</span>
            </div>

            <div class="desc" *ngIf="description()">{{ description() }}</div>
          </div>
        </div>

        <div class="note">
          <b>Required:</b> Brand, Model, Type, Price, Horsepower, Top speed, Image URL.
        </div>
      </div>
    </section>

  </div>
  `,
  styles: [`
    .page{max-width:1240px;margin:0 auto;padding:14px 18px 28px;}
    .topbar{position:sticky;top:0;z-index:50;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;
      padding:12px 0;background:linear-gradient(180deg,rgba(255,255,255,.85),rgba(255,255,255,.55));backdrop-filter:blur(12px);border-bottom:1px solid rgba(0,0,0,.08);}
    :host-context(.dark) .topbar{background:linear-gradient(180deg,rgba(18,18,18,.72),rgba(18,18,18,.35));border-bottom-color:rgba(255,255,255,.10);}
    .back{text-decoration:none;color:inherit;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.45);border:1px solid rgba(0,0,0,.08)}
    :host-context(.dark) .back{background:rgba(18,18,18,.25);border-color:rgba(255,255,255,.10);color:#fff}
    .title h1{margin:0;font-size:22px;font-weight:900}
    .title p{margin:4px 0 0;opacity:.75}
    .right{display:flex;gap:10px;flex-wrap:wrap}
    .layout{margin-top:14px;display:grid;grid-template-columns:1.2fr .9fr;gap:14px;align-items:start;}
    @media (max-width:980px){.layout{grid-template-columns:1fr;}}
    .card{border-radius:22px;border:1px solid rgba(0,0,0,.08);background:rgba(255,255,255,.78);backdrop-filter:blur(12px);padding:14px;}
    :host-context(.dark) .card{border-color:rgba(255,255,255,.10);background:rgba(18,18,18,.25);color:#fff}
    .cardHead{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
    .labelTop{font-weight:900}
    .muted{opacity:.75;font-size:13px}
    .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
    .field{display:grid;gap:6px;}
    .field.wide{grid-column:1/-1;}
    label{font-size:12px;opacity:.8}
    input,select,textarea{width:100%;padding:10px 12px;border-radius:14px;border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.65);outline:none;}
    textarea{resize:vertical}
    :host-context(.dark) input,:host-context(.dark) select,:host-context(.dark) textarea{border-color:rgba(255,255,255,.14);background:rgba(18,18,18,.25);color:#fff}
    .hint{font-size:12px;opacity:.75}
    .chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
    .chip{padding:6px 10px;border-radius:999px;border:1px solid rgba(0,0,0,.10);background:rgba(255,255,255,.7);font-size:12px}
    :host-context(.dark) .chip{border-color:rgba(255,255,255,.14);background:rgba(18,18,18,.25);color:#fff}
    .btn{cursor:pointer;padding:10px 12px;border-radius:14px;border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.7);text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:8px;color:inherit;}
    :host-context(.dark) .btn{border-color:rgba(255,255,255,.14);background:rgba(18,18,18,.25);color:#fff}
    .btn.primary{background:#111;color:#fff;border-color:#111}
    :host-context(.dark) .btn.primary{background:#fff;color:#111;border-color:#fff}
    .btn.ghost{opacity:.92}
    .btn:disabled{opacity:.55;cursor:not-allowed}
    .footerRow{margin-top:12px;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap}
    .btnRow{display:flex;gap:10px;flex-wrap:wrap}
    .error{color:#b91c1c;font-weight:700}
    .pill{padding:6px 10px;border-radius:999px;border:1px solid rgba(0,0,0,.10);background:rgba(0,0,0,.03);font-size:12px}
    :host-context(.dark) .pill{border-color:rgba(255,255,255,.14);background:rgba(255,255,255,.06)}
    .previewCard{border-radius:20px;overflow:hidden;border:1px solid rgba(0,0,0,.08);background:rgba(255,255,255,.7)}
    :host-context(.dark) .previewCard{border-color:rgba(255,255,255,.12);background:rgba(18,18,18,.18)}
    .media{position:relative;height:180px;background:rgba(0,0,0,.06)}
    .media img{width:100%;height:100%;object-fit:cover;display:block}
    .priceTag{position:absolute;top:10px;right:10px;padding:6px 10px;border-radius:999px;color:#fff;font-weight:900;background:linear-gradient(135deg,rgba(124,58,237,.85),rgba(34,197,94,.75));border:1px solid rgba(255,255,255,.18);}
    .pBody{padding:12px}
    .pTitle{font-weight:900;font-size:18px}
    .pSub{opacity:.75;margin-top:4px;font-size:13px}
    .stats{margin-top:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
    .stat{padding:10px;border-radius:16px;border:1px solid rgba(0,0,0,.06);background:rgba(0,0,0,.02)}
    :host-context(.dark) .stat{border-color:rgba(255,255,255,.10);background:rgba(255,255,255,.04)}
    .k{font-size:12px;opacity:.72}
    .v{font-weight:900;margin-top:2px}
    .u{font-size:12px;opacity:.75;margin-left:6px}
    .desc{margin-top:10px;opacity:.85;font-size:13px}
    .note{margin-top:12px;opacity:.8;font-size:13px}
  `]
})
export class AddCarPage {
  private http = inject(HttpClient);
  private router = inject(Router);

  private baseUrl = 'http://localhost:3000/cars';

  brand = signal('');
  model = signal('');
  type = signal<CarType>('Sedan');
  year = signal<number | undefined>(undefined);

  price = signal<number>(0);
  horsepower = signal<number>(0);
  topSpeed = signal<number>(0);

  zeroTo100 = signal<number | undefined>(undefined);
  torqueNm = signal<number | undefined>(undefined);
  drivetrain = signal<string>('');
  transmission = signal<string>('');

  imageUrl = signal('');
  description = signal('');
  extrasRaw = signal('');

  saving = signal(false);
  errorMsg = signal('');

  fallbackUrl = 'https://picsum.photos/seed/addcar-preview/1200/700';

  // ✅ FIXED: no "Supercar" here
  setTypeFromEvent(e: Event) {
    const v = this.getSelect(e);
    const allowed: CarType[] = ['Sedan','SUV','Coupe','Sport','Hatchback','Wagon','Truck'];

    if ((allowed as unknown as string[]).includes(v)) {
      this.type.set(v as CarType);
    } else {
      this.type.set('Sedan');
    }
  }

  extras = computed(() => {
    const raw = this.extrasRaw().trim();
    if (!raw) return [];
    return raw.split(',').map(x => x.trim()).filter(Boolean).slice(0, 30);
  });

  isValid = computed(() => (
    this.brand().trim().length >= 2 &&
    this.model().trim().length >= 1 &&
    !!this.type() &&
    Number(this.price()) > 0 &&
    Number(this.horsepower()) > 0 &&
    Number(this.topSpeed()) > 0 &&
    this.imageUrl().trim().startsWith('http')
  ));

  getText(e: Event): string {
    return (e.target as HTMLInputElement | HTMLTextAreaElement).value ?? '';
  }
  getSelect(e: Event): string {
    return (e.target as HTMLSelectElement).value ?? '';
  }
  getNum(e: Event): number {
    const n = Number((e.target as HTMLInputElement).value ?? '0');
    return Number.isFinite(n) ? n : 0;
  }
  getNumOrUndef(e: Event): number | undefined {
    const raw = ((e.target as HTMLInputElement).value ?? '').trim();
    if (!raw) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  }

  formatMoney(n: any) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '—';
    return '$' + v.toLocaleString();
  }

  fillDemo() {
    this.brand.set('Mercedes');
    this.model.set('AMG GT');
    this.type.set('Sport');
    this.year.set(2020);
    this.price.set(135000);
    this.horsepower.set(523);
    this.topSpeed.set(310);
    this.zeroTo100.set(3.8);
    this.torqueNm.set(670);
    this.drivetrain.set('RWD');
    this.transmission.set('Automatic');
    this.imageUrl.set('https://images.unsplash.com/photo-1503376780353-7e6692767b70?fm=jpg&ixlib=rb-4.1.0&q=80&w=1600');
    this.description.set('A modern grand tourer with brutal acceleration and premium design.');
    this.extrasRaw.set('Leather, Navigation, Sport Exhaust, Launch Control, Adaptive Cruise');
  }

  reset() {
    this.brand.set('');
    this.model.set('');
    this.type.set('Sedan');
    this.year.set(undefined);
    this.price.set(0);
    this.horsepower.set(0);
    this.topSpeed.set(0);
    this.zeroTo100.set(undefined);
    this.torqueNm.set(undefined);
    this.drivetrain.set('');
    this.transmission.set('');
    this.imageUrl.set('');
    this.description.set('');
    this.extrasRaw.set('');
    this.errorMsg.set('');
  }

  save() {
    this.errorMsg.set('');
    if (!this.isValid()) {
      this.errorMsg.set('Please fill all required fields correctly.');
      return;
    }

    const payload: Car = {
      id: String(Date.now()),
      brand: this.brand().trim(),
      model: this.model().trim(),
      type: this.type(),
      price: Number(this.price()),
      horsepower: Number(this.horsepower()),
      topSpeed: Number(this.topSpeed()),
      imageUrl: this.imageUrl().trim(),
      extras: this.extras(),
      year: this.year(),
      zeroTo100: this.zeroTo100(),
      torqueNm: this.torqueNm(),
      drivetrain: this.drivetrain() || undefined,
      transmission: this.transmission() || undefined,
      description: this.description().trim() || undefined
    };

    this.saving.set(true);

    this.http.post<Car>(this.baseUrl, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/catalog']);
      },
      error: () => {
        this.saving.set(false);
        this.errorMsg.set('Save failed. Make sure json-server is running on http://localhost:3000');
      }
    });
  }

  onImgError(e: Event) {
    const img = e.target as HTMLImageElement | null;
    if (!img) return;
    if (img.dataset['fallback'] === '1') return;
    img.dataset['fallback'] = '1';
    img.src = this.fallbackUrl;
  }
}
