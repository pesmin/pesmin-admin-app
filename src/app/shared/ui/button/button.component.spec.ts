import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ButtonComponent } from './button.component';

describe('ButtonComponent', () => {
  let fixture: ComponentFixture<ButtonComponent>;
  let component: ButtonComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders default button properly', () => {
    expect(component).toBeTruthy();
    const btn = fixture.nativeElement.querySelector('button');
    expect(btn.classList).toContain('btn-secondary');
    expect(btn.classList).toContain('btn-md');
  });

  it('handles loading state by showing spinner and disabling', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('button');
    expect(btn.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('app-loading-spinner')).toBeTruthy();
  });

  it('emits clicked event on button click when not disabled', () => {
    let clicked = false;
    component.clicked.subscribe(() => (clicked = true));

    const btn = fixture.nativeElement.querySelector('button');
    btn.click();
    expect(clicked).toBe(true);
  });
});
