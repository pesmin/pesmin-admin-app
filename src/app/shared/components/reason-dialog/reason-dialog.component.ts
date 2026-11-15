import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';

export const MIN_REASON = 5;

/** Confirm dialog that requires a written reason; every sensitive admin action goes through it. */
@Component({
  selector: 'app-reason-dialog',
  imports: [FormsModule, ConfirmDialogComponent],
  template: `
    <app-confirm-dialog
      [isOpen]="isOpen()"
      [title]="title()"
      [confirmText]="confirmText()"
      [confirmVariant]="danger() ? 'danger' : 'primary'"
      [confirmDisabled]="reason().trim().length < min"
      [loading]="loading()"
      (confirmed)="confirmed.emit(reason().trim()); reason.set('')"
      (cancelled)="reason.set(''); cancelled.emit()"
    >
      <div class="field">
        <label for="reason">{{ label() }}</label>
        <textarea id="reason" class="textarea" rows="3" maxlength="500" [ngModel]="reason()" (ngModelChange)="reason.set($event)"></textarea>
      </div>
    </app-confirm-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReasonDialogComponent {
  readonly isOpen = input(false);
  readonly title = input.required<string>();
  readonly confirmText = input('Confirm');
  readonly label = input('Reason');
  readonly danger = input(false);
  readonly loading = input(false);
  readonly confirmed = output<string>();
  readonly cancelled = output<void>();
  protected readonly min = MIN_REASON;
  protected readonly reason = signal('');
}
