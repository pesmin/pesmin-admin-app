import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorBannerComponent } from './error-banner.component';

describe('ErrorBannerComponent', () => {
  let fixture: ComponentFixture<ErrorBannerComponent>;
  let component: ErrorBannerComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ErrorBannerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ErrorBannerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders error message', () => {
    fixture.componentRef.setInput('message', 'Custom error');
    fixture.detectChanges();

    const text = fixture.nativeElement.querySelector('.error-text');
    expect(text.textContent).toContain('Custom error');
  });

  it('emits retried event on retry button click', () => {
    let retried = false;
    component.retried.subscribe(() => (retried = true));

    const btn = fixture.nativeElement.querySelector('.retry-btn');
    btn.click();
    expect(retried).toBe(true);
  });
});
