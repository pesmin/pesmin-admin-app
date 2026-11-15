import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-skeleton-loader',
  templateUrl: './skeleton-loader.component.html',
  styleUrl: './skeleton-loader.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonLoaderComponent {
  readonly variant = input<'table-row' | 'card' | 'title' | 'text'>('table-row');
  readonly count = input(5);
  protected readonly items = computed(() => Array.from({ length: this.count() }, (_, i) => i));
}
