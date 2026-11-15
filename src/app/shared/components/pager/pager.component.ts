import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonComponent } from '../../ui/button/button.component';

@Component({
  selector: 'app-pager',
  imports: [ButtonComponent],
  templateUrl: './pager.component.html',
  styleUrl: './pager.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PagerComponent {
  readonly hasPrev = input<boolean>(false);
  readonly hasNext = input<boolean>(false);
  readonly rangeLabel = input<string | undefined>(undefined);

  readonly prevClicked = output<void>();
  readonly nextClicked = output<void>();

  protected onPrev(): void {
    if (this.hasPrev()) {
      this.prevClicked.emit();
    }
  }

  protected onNext(): void {
    if (this.hasNext()) {
      this.nextClicked.emit();
    }
  }
}
