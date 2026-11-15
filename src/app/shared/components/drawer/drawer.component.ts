import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';
import { IconComponent } from '../../ui/icon/icon.component';

@Component({
  selector: 'app-drawer',
  imports: [IconComponent],
  templateUrl: './drawer.component.html',
  styleUrl: './drawer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DrawerComponent {
  readonly isOpen = input<boolean>(false);
  readonly title = input.required<string>();
  readonly subtitle = input<string | undefined>(undefined);
  readonly width = input<string>('520px');

  // Outputs: support both closed (standard) and closeDrawer (legacy parity)
  readonly closed = output<void>();
  readonly closeDrawer = output<void>();

  @HostListener('document:keydown.escape')
  protected handleEscape(): void {
    if (this.isOpen()) {
      this.close();
    }
  }

  protected close(): void {
    this.closed.emit();
    this.closeDrawer.emit();
  }
}
