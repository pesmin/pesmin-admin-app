import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DrawerComponent } from './drawer.component';

describe('DrawerComponent', () => {
  let fixture: ComponentFixture<DrawerComponent>;
  let component: DrawerComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DrawerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DrawerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('does not render panel when isOpen is false', () => {
    fixture.componentRef.setInput('isOpen', false);
    fixture.componentRef.setInput('title', 'Details');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.drawer-panel')).toBeNull();
  });

  it('renders panel and emits closed when close button clicked', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('title', 'Details');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.drawer-panel')).toBeTruthy();

    let closed = false;
    component.closed.subscribe(() => (closed = true));

    const btn = fixture.nativeElement.querySelector('.drawer-close');
    btn.click();
    expect(closed).toBe(true);
  });
});
