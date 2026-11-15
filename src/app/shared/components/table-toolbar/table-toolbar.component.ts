import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../ui/icon/icon.component';

@Component({
  selector: 'app-table-toolbar',
  imports: [FormsModule, IconComponent],
  templateUrl: './table-toolbar.component.html',
  styleUrl: './table-toolbar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableToolbarComponent {
  readonly placeholder = input<string>('Search...');
  readonly searchQuery = input<string>('');
  readonly showSearch = input<boolean>(true);
  readonly count = input<string | undefined>(undefined);

  readonly searchQueryChange = output<string>();
  readonly searchSubmitted = output<void>();

  protected onInput(val: string): void {
    this.searchQueryChange.emit(val);
  }

  protected onSubmit(): void {
    this.searchSubmitted.emit();
  }
}
