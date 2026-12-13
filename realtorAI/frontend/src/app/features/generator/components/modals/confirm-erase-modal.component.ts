import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AppModalComponent } from '../../../../shared/components/app-modal/app-modal.component';

@Component({
  selector: 'app-confirm-erase-modal',
  standalone: true,
  imports: [AppModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen()"
      title="Confirm Data Erasure"
      subtitle="This action cannot be undone"
      (closeRequested)="cancelRequested.emit()"
    >
      <div class="confirm-body">
        <div class="danger-circle">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M3 6h18"></path>
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
          </svg>
        </div>
        <p class="confirm-desc">
          Are you sure you want to erase your device identifier, saved listings history, and reset your quota?
        </p>
      </div>

      <div modal-actions class="confirm-actions">
        <button type="button" class="btn-cancel" (click)="cancelRequested.emit()">Cancel</button>
        <button type="button" class="btn-confirm" (click)="confirmRequested.emit()">Yes, Erase Everything</button>
      </div>
    </app-modal>
  `,
  styles: [`
    .confirm-body { display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; padding: 8px 4px; }
    .danger-circle {
      width: 56px; height: 56px; border-radius: 50%; background: #fee2e2; color: #ef4444;
      display: flex; align-items: center; justify-content: center;
      svg { width: 28px; height: 28px; }
    }
    .confirm-desc { margin: 0; font-size: 0.82rem; color: #64748b; line-height: 1.5; }
    .confirm-actions { display: flex; gap: 10px; width: 100%; }
    .btn-cancel { flex: 1; padding: 12px 14px; border-radius: 14px; background: #f1f5f9; color: #0f172a; border: none; font-size: 0.84rem; font-weight: 700; cursor: pointer; }
    .btn-confirm { flex: 1.3; padding: 12px 14px; border-radius: 14px; background: #dc2626; color: #fff; border: none; font-size: 0.84rem; font-weight: 700; cursor: pointer; }
  `]
})
export class ConfirmEraseModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly cancelRequested = output<void>();
  readonly confirmRequested = output<void>();
}
