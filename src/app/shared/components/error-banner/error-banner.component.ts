import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '../../ui/icon/icon.component';

@Component({
  selector: 'app-error-banner',
  imports: [IconComponent],
  templateUrl: './error-banner.component.html',
  styleUrl: './error-banner.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorBannerComponent {
  readonly message = input<string>('An error occurred.');
  readonly retryable = input<boolean>(true);

  readonly retried = output<void>();

  protected onRetry(): void {
    this.retried.emit();
  }
}
