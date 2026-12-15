import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { AgentProfileInterface } from '../../../../core/interfaces/agent-profile.interface';
import { AgentProfileService } from '../../../../core/services/agent-profile.service';
import { HistoryDrawerComponent } from '../../components/history-drawer/history-drawer.component';
import { ConfirmEraseModalComponent } from '../../components/modals/confirm-erase-modal.component';
import { LegalModalComponent } from '../../components/modals/legal-modal.component';
import { ProModalComponent } from '../../components/modals/pro-modal.component';
import { ProfileModalComponent } from '../../components/modals/profile-modal.component';
import { QuotaModalComponent } from '../../components/modals/quota-modal.component';
import { SecurityAlertModalComponent } from '../../components/modals/security-alert-modal.component';
import { PhotoUploaderComponent } from '../../components/photo-uploader/photo-uploader.component';
import { PropertyFormComponent } from '../../components/property-form/property-form.component';
import { QuotaHeaderComponent } from '../../components/quota-header/quota-header.component';
import { VariantViewerComponent } from '../../components/variant-viewer/variant-viewer.component';
import { WelcomeScreenComponent } from '../../components/welcome-screen/welcome-screen.component';
import { GeneratorFacade } from '../../facades/generator.facade';
import { GeneratedListingInterface } from '../../interfaces/generated-listing.interface';
import { PropertyFormInterface } from '../../interfaces/property-form.interface';

@Component({
  selector: 'app-generator-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    QuotaHeaderComponent,
    PhotoUploaderComponent,
    PropertyFormComponent,
    VariantViewerComponent,
    HistoryDrawerComponent,
    WelcomeScreenComponent,
    ProModalComponent,
    QuotaModalComponent,
    LegalModalComponent,
    SecurityAlertModalComponent,
    ProfileModalComponent,
    ConfirmEraseModalComponent
  ],
  templateUrl: './generator-page.component.html',
  styleUrl: './generator-page.component.scss'
})
export class GeneratorPageComponent {
  protected readonly facade = inject(GeneratorFacade);
  protected readonly agentProfileService = inject(AgentProfileService);

  protected readonly showWelcomeScreen = signal<boolean>(true);
  protected readonly photos = signal<ReadonlyArray<string>>([]);
  protected readonly activeTabNav = signal<'studio' | 'saved'>('studio');
  protected readonly activeModal = signal<'pro' | 'legal' | 'quota' | 'profile' | 'confirm_erase' | null>(null);
  protected readonly isNavHidden = signal<boolean>(false);

  private lastScrollY = 0;

  @HostListener('window:scroll')
  protected onWindowScroll(): void {
    const currentY = window.scrollY || document.documentElement.scrollTop || 0;
    if (currentY <= 40) {
      this.isNavHidden.set(false);
    } else if (currentY > this.lastScrollY + 8) {
      this.isNavHidden.set(true);
    } else if (currentY < this.lastScrollY - 4) {
      this.isNavHidden.set(false);
    }
    this.lastScrollY = currentY;
  }

  protected onWelcomeCompleted(): void {
    this.showWelcomeScreen.set(false);
  }

  protected async onPhotoSelected(event: { dataUrl: string; fileName?: string }): Promise<void> {
    const isSafe = await this.facade.verifyPhoto(event.dataUrl, event.fileName);
    if (isSafe) {
      this.photos.update(prev => [...prev, event.dataUrl]);
    }
  }

  protected onPhotoRemoved(index: number): void {
    this.photos.update(prev => prev.filter((_, i) => i !== index));
  }

  protected onFormSubmitted(form: PropertyFormInterface): void {
    if (this.facade.isOutOfCredits()) {
      this.activeModal.set('quota');
      return;
    }
    this.facade.generate(form);
  }

  protected onCopyRequested(event: { text: string; key: string }): void {
    this.facade.copyText(event.text, event.key);
  }

  protected onShareRequested(event: { title: string; text: string; imageDataUrl?: string }): void {
    this.facade.share(event.title, event.text, event.imageDataUrl);
  }

  protected onHistorySelected(item: GeneratedListingInterface): void {
    this.facade.selectFromHistory(item);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected onItemDeleted(id: string): void {
    this.facade.deleteFromHistory(id);
  }

  protected onNewListing(): void {
    this.facade.clearActive();
  }

  protected onCreateNewFromSaved(): void {
    this.activeTabNav.set('studio');
    this.facade.clearActive();
  }

  protected async onStartProTrial(): Promise<void> {
    await this.facade.activateProSubscription();
    this.closeModal();
  }

  protected async onSaveProfile(profile: AgentProfileInterface): Promise<void> {
    await this.agentProfileService.saveProfile(profile);
    setTimeout(() => this.closeModal(), 500);
  }

  protected async onConfirmEraseAllData(): Promise<void> {
    await this.facade.resetCreditsAndAccount();
    this.closeModal();
  }

  protected closeModal(): void {
    this.activeModal.set(null);
  }
}
