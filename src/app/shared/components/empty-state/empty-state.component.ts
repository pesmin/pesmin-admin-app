import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly message = input<string>('No items found.');
  readonly actionText = input<string | undefined>(undefined);

  readonly actionClicked = output<void>();

  protected onAction(): void {
    this.actionClicked.emit();
  }
}
