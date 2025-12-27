import { Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ComparisonStorageService } from '../../core/storage/comparison-storage.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
  <header class="header">
    <div class="inner">
      <a routerLink="/catalog" class="logo">
        <span class="logoMark">◼</span>
        <span class="logoText">Comparison App</span>
      </a>

      <nav class="nav">
        <a routerLink="/catalog" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Catalog</a>
        <a routerLink="/compare" routerLinkActive="active">
          Compare
          <span class="count" *ngIf="count()">{{ count() }}</span>
        </a>
        <a routerLink="/add" routerLinkActive="active">Add Car</a>
      </nav>

      <div class="right">
        <button class="pillBtn" (click)="toggleTheme()">
          <span class="dot"></span>
          {{ theme() === 'dark' ? 'Dark' : 'Light' }}
        </button>
      </div>
    </div>
  </header>
  `,
  styles: [`
    .header{
      position: sticky; top:0; z-index: 50;
      backdrop-filter: blur(10px);
      background: rgba(255,255,255,.75);
      border-bottom: 1px solid rgba(0,0,0,.07);
    }
    :host-context(.dark) .header{
      background: rgba(18,18,18,.75);
      border-bottom: 1px solid rgba(255,255,255,.08);
    }

    .inner{
      max-width: 1240px;
      margin: 0 auto;
      padding: 12px 18px;
      display:flex;
      align-items:center;
      justify-content: space-between;
      gap: 14px;
    }

    .logo{ display:flex; gap: 10px; align-items:center; text-decoration:none; color: inherit; }
    .logoMark{
      width: 32px; height: 32px; border-radius: 10px;
      display:flex; align-items:center; justify-content:center;
      background: #111; color: #fff; font-size: 14px;
    }
    :host-context(.dark) .logoMark{ background:#fff; color:#111; }
    .logoText{ font-weight: 850; letter-spacing: .2px; }

    .nav{ display:flex; gap: 10px; align-items:center; flex-wrap: wrap; }
    .nav a{
      text-decoration:none; color: inherit;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid transparent;
      opacity: .86;
      transition: background .12s ease, opacity .12s ease, border-color .12s ease;
    }
    .nav a:hover{ opacity: 1; background: rgba(0,0,0,.04); }
    :host-context(.dark) .nav a:hover{ background: rgba(255,255,255,.06); }

    .nav a.active{
      opacity: 1;
      border-color: rgba(0,0,0,.12);
      background: rgba(0,0,0,.035);
    }
    :host-context(.dark) .nav a.active{
      border-color: rgba(255,255,255,.12);
      background: rgba(255,255,255,.06);
    }

    .count{
      display:inline-flex; align-items:center; justify-content:center;
      margin-left: 8px;
      min-width: 18px; height: 18px;
      padding: 0 6px;
      border-radius: 999px;
      background: #111; color:#fff;
      font-size: 12px;
    }
    :host-context(.dark) .count{ background:#fff; color:#111; }

    .right{ display:flex; gap: 10px; align-items:center; }
    .pillBtn{
      display:inline-flex; gap: 10px; align-items:center;
      padding: 10px 12px;
      border-radius: 999px;
      border: 1px solid rgba(0,0,0,.12);
      background: rgba(255,255,255,.6);
      cursor: pointer;
    }
    :host-context(.dark) .pillBtn{
      border-color: rgba(255,255,255,.14);
      background: rgba(18,18,18,.25);
      color: #fff;
    }
    .dot{ width: 10px; height: 10px; border-radius: 999px; background: #111; display:inline-block; }
    :host-context(.dark) .dot{ background:#fff; }
  `]
})
export class NavbarComponent {
  private storage = inject(ComparisonStorageService);

  theme = signal<'light'|'dark'>(this.readTheme());
  count = computed(() => this.storage.loadCurrent().length);

  constructor() {
    effect(() => {
      document.documentElement.classList.toggle('dark', this.theme() === 'dark');
      localStorage.setItem('theme_v1', this.theme());
    });
  }

  toggleTheme() {
    this.theme.set(this.theme() === 'dark' ? 'light' : 'dark');
  }

  private readTheme(): 'light'|'dark' {
    const t = (localStorage.getItem('theme_v1') || 'light').toLowerCase();
    return (t === 'dark') ? 'dark' : 'light';
  }
}
