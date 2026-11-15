import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BadgeComponent } from './badge.component';

describe('BadgeComponent', () => {
  let fixture: ComponentFixture<BadgeComponent>;
  let component: BadgeComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BadgeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(BadgeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders default neutral badge', () => {
    expect(component).toBeTruthy();
    const span = fixture.nativeElement.querySelector('span');
    expect(span.classList).toContain('badge-neutral');
  });

  it('renders status dot when dot input is true', () => {
    fixture.componentRef.setInput('dot', true);
    fixture.detectChanges();

    const dot = fixture.nativeElement.querySelector('.badge-dot');
    expect(dot).toBeTruthy();
  });
});
