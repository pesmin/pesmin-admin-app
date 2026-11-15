import { ChangeDetectionStrategy, Component, HostListener, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '../../ui/button/button.component';
import { IconComponent } from '../../ui/icon/icon.component';

@Component({
  selector: 'app-confirm-dialog',
  imports: [FormsModule, ButtonComponent, IconComponent],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  readonly isOpen = input<boolean>(false);
  readonly title = input.required<string>();
  readonly message = input<string>('');
  readonly confirmText = input<string>('Confirm');
  readonly confirmVariant = input<'primary' | 'danger'>('danger');
  readonly cancelText = input<string>('Cancel');
  readonly loading = input<boolean>(false);
  readonly requireConfirmationText = input<string | undefined>(undefined);
  readonly confirmDisabled = input<boolean>(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected readonly typedValue = signal('');

  protected readonly canConfirm = computed(() => {
    if (this.confirmDisabled()) return false;
    const req = this.requireConfirmationText();
    if (!req) return true;
    return this.typedValue().trim() === req.trim();
  });

  @HostListener('document:keydown.escape')
  protected handleEscape(): void {
    if (this.isOpen() && !this.loading()) {
      this.cancel();
    }
  }

  protected confirm(): void {
    if (this.canConfirm() && !this.loading()) {
      this.confirmed.emit();
    }
  }

  protected cancel(): void {
    if (!this.loading()) {
      this.typedValue.set('');
      this.cancelled.emit();
    }
  }
}
