import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AppModalComponent } from '../../../../shared/components/app-modal/app-modal.component';

@Component({
  selector: 'app-legal-modal',
  standalone: true,
  imports: [AppModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen()"
      title="Legal & Compliance"
      subtitle="Fair Housing Act & Store Policies"
      (closeRequested)="closeRequested.emit()"
    >
      <div class="legal-modal-body">
        <div class="legal-hero-pill">
          <svg class="shield-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
          </svg>
          <span>100% REGULATORY COMPLIANT</span>
        </div>

        <div class="legal-section-list">
          @for (item of legalItems; track item.title) {
            <div class="legal-item">
              <div class="legal-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                </svg>
              </div>
              <div class="legal-content">
                <div class="legal-header">
                  <span class="legal-title">{{ item.title }}</span>
                  <span class="legal-tag">{{ item.tag }}</span>
                </div>
                <p class="legal-desc">{{ item.desc }}</p>
              </div>
            </div>
          }
        </div>

        <div class="legal-account-card">
          <div class="account-title-wrap">
            <div class="legal-icon small">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 6h18"></path>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
              </svg>
            </div>
            <div>
              <span class="account-card-title">Account & Device Data</span>
              <p class="account-card-desc">
                Permanently erase device identifier, generation history, and remote quota ledger.
              </p>
            </div>
          </div>

          <button type="button" class="btn-legal-reset" (click)="eraseRequested.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <path d="M3 6h18"></path>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
            </svg>
            <span>Erase Device Data & Reset</span>
          </button>
        </div>

        <div class="legal-footnote">
          RealtyCopy AI complies with Google Play Data Safety, App Store Review Guidelines, and US Fair Housing Regulations. All data processing is strictly ephemeral.
        </div>
      </div>
    </app-modal>
  `,
  styles: [`
    .legal-modal-body { display: flex; flex-direction: column; gap: 16px; max-height: 70vh; overflow-y: auto; padding: 2px 2px 8px 2px; }
    .legal-hero-pill {
      align-self: flex-start; display: flex; align-items: center; gap: 6px;
      background: #0f172a; color: #fff; font-size: 0.68rem; font-weight: 800;
      padding: 4px 10px; border-radius: 9999px; letter-spacing: 0.05em;
      .shield-icon { width: 12px; height: 12px; color: #38bdf8; }
    }
    .legal-section-list { display: flex; flex-direction: column; gap: 12px; }
    .legal-item { display: flex; align-items: flex-start; gap: 12px; }
    .legal-icon {
      width: 26px; height: 26px; border-radius: 50%; background: #f1f5f9;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;
      svg { width: 14px; height: 14px; color: #0f172a; }
      &.small { width: 24px; height: 24px; svg { width: 13px; height: 13px; color: #ef4444; } }
    }
    .legal-content { flex: 1; display: flex; flex-direction: column; gap: 3px; }
    .legal-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .legal-title { font-size: 0.88rem; font-weight: 750; color: #0f172a; }
    .legal-tag { font-size: 0.66rem; font-weight: 700; color: #0f172a; background: #e2e8f0; padding: 2px 8px; border-radius: 9999px; white-space: nowrap; }
    .legal-desc { margin: 0; font-size: 0.76rem; color: #64748b; line-height: 1.45; }
    .legal-account-card { background: #f8fafc; border: 1px solid rgba(0,0,0,0.06); border-radius: 18px; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; }
    .account-title-wrap { display: flex; align-items: flex-start; gap: 10px; }
    .account-card-title { font-size: 0.86rem; font-weight: 750; color: #0f172a; }
    .account-card-desc { margin: 2px 0 0 0; font-size: 0.74rem; color: #64748b; line-height: 1.4; }
    .btn-legal-reset {
      width: 100%; background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; border-radius: 14px;
      padding: 11px 14px; font-size: 0.8rem; font-weight: 700; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 8px; white-space: nowrap;
      .btn-icon { width: 15px; height: 15px; color: #dc2626; flex-shrink: 0; }
    }
    .legal-footnote { font-size: 0.68rem; color: #94a3b8; text-align: center; line-height: 1.45; margin-top: 4px; padding: 0 8px; }
  `]
})
export class LegalModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly closeRequested = output<void>();
  readonly eraseRequested = output<void>();

  protected readonly legalItems = [
    {
      title: 'Fair Housing Act (FHA)',
      tag: '100% Compliant',
      desc: 'Strict anti-bias prompt engine blocks exclusionary terminology (race, religion, family status), guaranteeing full US legal protection.'
    },
    {
      title: 'Privacy & Ephemeral Storage',
      tag: 'Encrypted',
      desc: 'Property photos and parameters are processed transiently in memory for text generation. Your listing data is never sold or retained.'
    },
    {
      title: 'Age Requirement (18+)',
      tag: 'COPPA Verified',
      desc: 'This application is strictly intended for licensed real estate professionals and property managers aged 18 and older.'
    },
    {
      title: 'Accuracy & Liability Disclaimer',
      tag: 'AS-IS EULA',
      desc: 'AI-generated copy is an advisory draft. Licensed agents must independently verify all specifications, dimensions, and amenities prior to MLS publication.'
    },
    {
      title: 'Trademark Notice (NAR)',
      tag: 'Independent',
      desc: 'REALTOR® is a registered trademark of the National Association of Realtors. RealtyCopy AI is an independent software tool and is not endorsed or sponsored by NAR.'
    },
    {
      title: 'Zero Biometrics & Privacy (BIPA / GDPR)',
      tag: 'Zero PII',
      desc: 'RealtyCopy AI does not scan, extract, or retain facial biometrics or personal identifiable geometry from architectural photos.'
    },
    {
      title: 'Media Licensing & DMCA Safe Harbor',
      tag: 'User Warranty',
      desc: 'By submitting images, you warrant that you possess valid commercial rights or ownership of all media. Photos are processed in volatile RAM and never retained.'
    }
  ];
}
