import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LoadingSpinnerComponent } from '../../components/loading-spinner/loading-spinner.component';
import { IconComponent } from '../icon/icon.component';
import { IconName } from '../icon/icons.registry';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-button',
  imports: [LoadingSpinnerComponent, IconComponent],
  templateUrl: './button.component.html',
  styleUrl: './button.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('secondary');
  readonly size = input<ButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly loading = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly fullWidth = input<boolean>(false);
  readonly ariaLabel = input<string | undefined>(undefined);
  readonly icon = input<IconName | string | undefined>(undefined);
  readonly iconPosition = input<'left' | 'right'>('left');

  // Outputs: support both clicked (standard) and buttonClick (legacy/template parity)
  readonly clicked = output<MouseEvent>();
  readonly buttonClick = output<MouseEvent>();

  protected readonly isEffectivelyDisabled = computed(() => this.disabled() || this.loading());

  protected readonly iconSize = computed<'xs' | 'sm' | 'md'>(() => {
    if (this.size() === 'sm') return 'xs';
    if (this.size() === 'lg') return 'md';
    return 'sm';
  });

  protected readonly buttonClass = computed(() => {
    const v = `btn-${this.variant()}`;
    const s = `btn-${this.size()}`;
    const w = this.fullWidth() ? 'w-full' : '';
    return `btn ${v} ${s} ${w}`;
  });

  protected handleClick(event: MouseEvent): void {
    if (!this.isEffectivelyDisabled()) {
      this.clicked.emit(event);
      this.buttonClick.emit(event);
    }
  }
}
