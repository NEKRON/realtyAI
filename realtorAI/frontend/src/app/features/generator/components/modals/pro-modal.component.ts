import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AppModalComponent } from '../../../../shared/components/app-modal/app-modal.component';

@Component({
  selector: 'app-pro-modal',
  standalone: true,
  imports: [AppModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen()"
      title="RealtyCopy Pro"
      subtitle="The AI Copywriter for Top Real Estate Agents"
      (closeRequested)="closeRequested.emit()"
    >
      <div class="pro-modal-body">
        <div class="pro-hero-pill">
          <svg class="star-icon" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
          <span>UNLIMITED ACCESS</span>
        </div>

        <div class="pro-benefits-list">
          @for (benefit of benefits; track benefit.title) {
            <div class="benefit-item">
              <div class="benefit-check">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
              <div class="benefit-texts">
                <span class="benefit-title">{{ benefit.title }}</span>
                <span class="benefit-desc">{{ benefit.desc }}</span>
              </div>
            </div>
          }
        </div>

        <div class="pro-pricing-box">
          <div class="price-header">
            <span class="price-amount">$19.99</span>
            <span class="price-cycle">/month</span>
          </div>
          <span class="trial-tag">7-Day Free Trial Included</span>
        </div>
      </div>

      <div modal-actions class="pro-modal-actions">
        <button type="button" class="btn-primary-pill" (click)="startTrialRequested.emit()">
          Start 7-Day Free Trial
        </button>
        <span class="store-disclaimer-text">
          Auto-renews at $19.99/mo after trial. Cancel anytime in your store subscriptions.
        </span>
      </div>
    </app-modal>
  `,
  styles: [`
    .pro-modal-body { display: flex; flex-direction: column; gap: 16px; }
    .pro-hero-pill {
      align-self: flex-start; display: flex; align-items: center; gap: 6px;
      background: #0f172a; color: #fff; font-size: 0.68rem; font-weight: 800;
      padding: 4px 10px; border-radius: 9999px; letter-spacing: 0.05em;
      .star-icon { width: 12px; height: 12px; color: #fbbf24; }
    }
    .pro-benefits-list { display: flex; flex-direction: column; gap: 12px; }
    .benefit-item { display: flex; align-items: flex-start; gap: 12px; }
    .benefit-check {
      width: 24px; height: 24px; border-radius: 50%; background: #f1f5f9;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px;
      svg { width: 14px; height: 14px; color: #0f172a; }
    }
    .benefit-texts { display: flex; flex-direction: column; gap: 2px; }
    .benefit-title { font-size: 0.88rem; font-weight: 750; color: #0f172a; }
    .benefit-desc { font-size: 0.76rem; color: #64748b; line-height: 1.4; }
    .pro-pricing-box {
      background: #f8fafc; border: 1px solid rgba(0,0,0,0.06); border-radius: 18px;
      padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;
    }
    .price-header { display: flex; align-items: baseline; gap: 2px; }
    .price-amount { font-size: 1.4rem; font-weight: 850; color: #0f172a; letter-spacing: -0.02em; }
    .price-cycle { font-size: 0.8rem; font-weight: 600; color: #64748b; }
    .trial-tag { font-size: 0.72rem; font-weight: 700; color: #0f172a; background: #e2e8f0; padding: 4px 10px; border-radius: 9999px; }
    .pro-modal-actions { display: flex; flex-direction: column; gap: 8px; align-items: center; }
    .btn-primary-pill {
      width: 100%; background: #0f172a; color: #fff; border: none; border-radius: 9999px;
      padding: 15px; font-size: 0.92rem; font-weight: 750; cursor: pointer;
      box-shadow: 0 4px 16px rgba(15,23,42,0.2);
    }
    .store-disclaimer-text { font-size: 0.68rem; color: #94a3b8; text-align: center; line-height: 1.4; max-width: 320px; }
  `]
})
export class ProModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly closeRequested = output<void>();
  readonly startTrialRequested = output<void>();

  protected readonly benefits = [
    { title: 'Unlimited Copy Generations', desc: 'Generate MLS, Zillow & Social variants for all your properties.' },
    { title: 'GPT-4o Vision HD Recognition', desc: 'Detect luxury countertops, floors and architectural finishes automatically.' },
    { title: 'Fair Housing Act Compliance', desc: 'Strict anti-bias legal guardrails protect you from liability.' }
  ];
}
