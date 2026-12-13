import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AppModalComponent } from '../../../../shared/components/app-modal/app-modal.component';

@Component({
  selector: 'app-quota-modal',
  standalone: true,
  imports: [AppModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen()"
      title="Generations Limit"
      subtitle="You have used all 5 free trial generations"
      (closeRequested)="closeRequested.emit()"
    >
      <div class="quota-modal-body">
        <div class="quota-icon-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        </div>
        <p class="quota-message">
          To keep generating MLS and social descriptions with GPT-4o Vision, upgrade to RealtyCopy Pro.
        </p>
      </div>

      <div modal-actions class="quota-modal-actions">
        <button type="button" class="btn-primary-pill" (click)="restoreCreditsRequested.emit()">
          ↺ Reset 5 Free Credits (Dev Mode)
        </button>
        <button type="button" class="btn-primary-pill btn-blue" (click)="upgradeRequested.emit()">
          Upgrade to Pro Unlimited
        </button>
        <button type="button" class="btn-secondary-link" (click)="viewSavedRequested.emit()">
          View Saved Listings
        </button>
      </div>
    </app-modal>
  `,
  styles: [`
    .quota-modal-body { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 10px 0; }
    .quota-icon-wrap {
      width: 52px; height: 52px; border-radius: 50%; background: #fef3c7;
      display: flex; align-items: center; justify-content: center; margin-bottom: 12px;
      svg { width: 26px; height: 26px; color: #d97706; }
    }
    .quota-message { margin: 0; font-size: 0.86rem; color: #475569; line-height: 1.5; }
    .quota-modal-actions { display: flex; flex-direction: column; gap: 8px; align-items: center; }
    .btn-primary-pill {
      width: 100%; background: #0f172a; color: #fff; border: none; border-radius: 9999px;
      padding: 14px; font-size: 0.9rem; font-weight: 750; cursor: pointer;
    }
    .btn-blue { background: #2563eb; }
    .btn-secondary-link { background: transparent; border: none; font-size: 0.82rem; font-weight: 700; color: #64748b; cursor: pointer; padding: 6px; }
  `]
})
export class QuotaModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly closeRequested = output<void>();
  readonly restoreCreditsRequested = output<void>();
  readonly upgradeRequested = output<void>();
  readonly viewSavedRequested = output<void>();
}
