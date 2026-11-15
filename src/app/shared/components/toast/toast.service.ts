import { Injectable, signal } from '@angular/core';

export type ToastType = 'info' | 'success' | 'danger';

export interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<ToastItem[]>([]);

  show(message: string, type: ToastType = 'info'): void {
    const id = this.nextId++;
    const item: ToastItem = { id, message, type };
    this.toasts.update((current) => [...current, item]);

    setTimeout(() => {
      this.dismiss(id);
    }, 4000);
  }

  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'danger');
  }

  info(message: string): void {
    this.show(message, 'info');
  }

  dismiss(id: number): void {
    this.toasts.update((current) => current.filter((t) => t.id !== id));
  }
}
