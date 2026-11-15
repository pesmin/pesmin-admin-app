import { DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { Page } from '@core/models/admin.models';

/** Offset-paged list state shared by every table screen. Call inside an injection context. */
export function pagedList<T>(fetch: (limit: number, offset: number) => Observable<Page<T>>, pageSize = 20) {
  const destroyRef = inject(DestroyRef);
  const items = signal<T[]>([]);
  const total = signal(0);
  const offset = signal(0);
  const loading = signal(true);
  const error = signal('');

  const hasPrev = computed(() => offset() > 0);
  const hasNext = computed(() => offset() + pageSize < total());
  const range = computed(() => {
    const t = total();
    return t === 0 ? '0' : `${offset() + 1}–${Math.min(offset() + pageSize, t)} of ${t}`;
  });

  function load(): void {
    loading.set(true);
    error.set('');
    fetch(pageSize, offset())
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (p) => {
          items.set(p.items);
          total.set(p.total);
          loading.set(false);
        },
        error: () => {
          error.set('Failed to load.');
          loading.set(false);
        },
      });
  }

  return {
    items, total, loading, error, hasPrev, hasNext, range, load,
    search: () => { offset.set(0); load(); },
    move: (dir: 1 | -1) => { offset.update((o) => Math.max(0, o + dir * pageSize)); load(); },
    patch: (fn: (list: T[]) => T[]) => items.update(fn),
  };
}
