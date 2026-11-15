import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { IconName, LUCIDE_ICONS } from './icons.registry';

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

@Component({
  selector: 'app-icon',
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly name = input.required<IconName | string>();
  readonly size = input<IconSize | string>('md');
  readonly strokeWidth = input<number>(2);
  readonly customClass = input<string>('');

  protected readonly svgContent = computed<SafeHtml>(() => {
    const raw = LUCIDE_ICONS[this.name()] || '';
    return this.sanitizer.bypassSecurityTrustHtml(raw);
  });

  protected readonly sizeClass = computed<string>(() => {
    const s = this.size();
    switch (s) {
      case 'xs':
        return 'w-3 h-3';
      case 'sm':
        return 'w-3.5 h-3.5';
      case 'md':
        return 'w-4 h-4';
      case 'lg':
        return 'w-5 h-5';
      case 'xl':
        return 'w-6 h-6';
      default:
        return s;
    }
  });
}
