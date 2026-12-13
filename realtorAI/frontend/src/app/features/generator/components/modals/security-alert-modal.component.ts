import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AppModalComponent } from '../../../../shared/components/app-modal/app-modal.component';
import { PhotoSecurityAlertInterface } from '../../interfaces/photo-security-alert.interface';

@Component({
  selector: 'app-security-alert-modal',
  standalone: true,
  imports: [AppModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="alert() !== null"
      title="Foto Bloqueada por Seguridad"
      subtitle="Moderación de Visión & Políticas de Tiendas"
      (closeRequested)="closeRequested.emit()"
    >
      <div class="security-modal-body">
        <div class="security-icon-circle">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
          </svg>
        </div>

        <div class="security-reason-box">
          <span class="reason-tag">Violación de Contenido Detectada</span>
          <p class="reason-message">{{ alert()?.message }}</p>
        </div>

        <p class="security-policy-desc">
          RealtyCopy AI implementa escaneo estricto de seguridad. Las imágenes que contengan material para adultos, pornografía, violencia, gore o fotos personales no inmobiliarias son rechazadas de inmediato y jamás se mostrarán ni almacenarán.
        </p>
      </div>

      <div modal-actions class="security-modal-actions">
        <button type="button" class="btn-danger-pill" (click)="closeRequested.emit()">
          Entendido y Continuar
        </button>
      </div>
    </app-modal>
  `,
  styles: [`
    .security-modal-body { display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; padding: 8px 4px; }
    .security-icon-circle {
      width: 64px; height: 64px; border-radius: 50%; background: #fee2e2; color: #ef4444;
      display: flex; align-items: center; justify-content: center; box-shadow: 0 0 24px rgba(239,68,68,0.2);
      svg { width: 34px; height: 34px; }
    }
    .security-reason-box {
      width: 100%; background: #fff1f2; border: 1px solid rgba(225,29,72,0.2); border-radius: 14px;
      padding: 12px 14px; display: flex; flex-direction: column; align-items: center; gap: 6px;
    }
    .reason-tag { font-size: 0.65rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #be123c; }
    .reason-message { margin: 0; font-size: 0.84rem; font-weight: 600; color: #881337; line-height: 1.4; }
    .security-policy-desc { margin: 0; font-size: 0.76rem; color: #64748b; line-height: 1.5; }
    .security-modal-actions { width: 100%; }
    .btn-danger-pill {
      width: 100%; background: #e11d48; color: #fff; border: none; border-radius: 9999px;
      padding: 15px; font-size: 0.92rem; font-weight: 750; cursor: pointer;
      box-shadow: 0 4px 14px rgba(225,29,72,0.35);
    }
  `]
})
export class SecurityAlertModalComponent {
  readonly alert = input<PhotoSecurityAlertInterface | null>(null);
  readonly closeRequested = output<void>();
}
