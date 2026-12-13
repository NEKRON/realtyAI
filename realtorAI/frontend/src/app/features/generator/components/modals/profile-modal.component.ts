import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { AgentProfileInterface, DEFAULT_AGENT_PROFILE } from '../../../../core/interfaces/agent-profile.interface';
import { AppModalComponent } from '../../../../shared/components/app-modal/app-modal.component';

@Component({
  selector: 'app-profile-modal',
  standalone: true,
  imports: [AppModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [isOpen]="isOpen()"
      title="Agent Profile"
      subtitle="Personalize your contact signature for listings"
      (closeRequested)="closeRequested.emit()"
    >
      <div class="profile-modal-body">
        <div class="profile-field-group">
          <label class="profile-label" for="agentNameInput">Full Name</label>
          <input
            id="agentNameInput"
            type="text"
            class="profile-input"
            maxlength="50"
            [value]="draft().fullName"
            (input)="updateDraft('fullName', $any($event.target).value)"
            placeholder="e.g. Alejandro Alvarez"
          />
        </div>

        <div class="profile-field-group">
          <label class="profile-label" for="agentCityInput">City / Market Area</label>
          <input
            id="agentCityInput"
            type="text"
            class="profile-input"
            maxlength="50"
            [value]="draft().city"
            (input)="updateDraft('city', $any($event.target).value)"
            placeholder="e.g. Miami & South Florida"
          />
        </div>

        <div class="profile-field-group">
          <label class="profile-label" for="agentPhoneInput">Phone / WhatsApp</label>
          <input
            id="agentPhoneInput"
            type="tel"
            class="profile-input"
            maxlength="24"
            [value]="draft().phone"
            (input)="updateDraft('phone', $any($event.target).value)"
            placeholder="e.g. +1 (305) 555-0199"
          />
        </div>

        <div class="profile-field-group">
          <label class="profile-label" for="agentEmailInput">Business Email</label>
          <input
            id="agentEmailInput"
            type="email"
            class="profile-input"
            maxlength="80"
            [value]="draft().email"
            (input)="updateDraft('email', $any($event.target).value)"
            placeholder="e.g. agent@realtycopy.com"
          />
        </div>

        <label class="profile-toggle-row">
          <div class="toggle-text">
            <span class="toggle-title">Include contact info in posts</span>
            <span class="toggle-desc">Automatically appends your name, phone & email to generated Zillow & Social posts.</span>
          </div>
          <input
            type="checkbox"
            class="toggle-checkbox"
            [checked]="draft().includeInPosts"
            (change)="updateDraft('includeInPosts', $any($event.target).checked)"
          />
        </label>
      </div>

      <div modal-actions class="profile-modal-actions">
        <button type="button" class="btn-primary-pill" (click)="onSave()">
          @if (savedFeedback()) {
            <span>Saved to Device ✓</span>
          } @else {
            <span>Save Agent Profile</span>
          }
        </button>
      </div>
    </app-modal>
  `,
  styles: [`
    .profile-modal-body { display: flex; flex-direction: column; gap: 12px; max-height: 65vh; overflow-y: auto; padding: 2px 2px 6px 2px; }
    .profile-field-group { display: flex; flex-direction: column; gap: 4px; }
    .profile-label { font-size: 0.72rem; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.04em; }
    .profile-input {
      width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 12px;
      border: 1px solid #cbd5e1; background: #f8fafc; font-size: 0.9rem; font-weight: 600; color: #0f172a; outline: none;
      &:focus { border-color: #0f172a; background: #fff; }
    }
    .profile-toggle-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px; cursor: pointer;
    }
    .toggle-text { display: flex; flex-direction: column; gap: 2px; }
    .toggle-title { font-size: 0.84rem; font-weight: 700; color: #0f172a; }
    .toggle-desc { font-size: 0.72rem; color: #64748b; line-height: 1.35; }
    .toggle-checkbox { width: 20px; height: 20px; accent-color: #0f172a; flex-shrink: 0; cursor: pointer; }
    .profile-modal-actions { width: 100%; }
    .btn-primary-pill {
      width: 100%; background: #0f172a; color: #fff; border: none; border-radius: 9999px;
      padding: 15px; font-size: 0.92rem; font-weight: 750; cursor: pointer;
    }
  `]
})
export class ProfileModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly initialProfile = input.required<AgentProfileInterface>();
  readonly closeRequested = output<void>();
  readonly saveRequested = output<AgentProfileInterface>();

  protected readonly draft = signal<AgentProfileInterface>(DEFAULT_AGENT_PROFILE);
  protected readonly savedFeedback = signal<boolean>(false);

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.draft.set({ ...this.initialProfile() });
        this.savedFeedback.set(false);
      }
    });
  }

  protected updateDraft(field: keyof AgentProfileInterface, value: string | boolean): void {
    this.draft.update(prev => ({ ...prev, [field]: value }));
  }

  protected onSave(): void {
    this.savedFeedback.set(true);
    this.saveRequested.emit(this.draft());
  }
}
