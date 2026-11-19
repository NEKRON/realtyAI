import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AppModalComponent } from '../../../../shared/components/app-modal/app-modal.component';
import { HistoryDrawerComponent } from '../../components/history-drawer/history-drawer.component';
import { PhotoUploaderComponent } from '../../components/photo-uploader/photo-uploader.component';
import { PropertyFormComponent } from '../../components/property-form/property-form.component';
import { QuotaHeaderComponent } from '../../components/quota-header/quota-header.component';
import { WelcomeScreenComponent } from '../../components/welcome-screen/welcome-screen.component';
import { VariantViewerComponent } from '../../components/variant-viewer/variant-viewer.component';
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
    AppModalComponent,
    WelcomeScreenComponent
  ],
  templateUrl: './generator-page.component.html',
  styleUrl: './generator-page.component.scss'
})
export class GeneratorPageComponent {
  protected readonly facade = inject(GeneratorFacade);

  protected readonly showWelcomeScreen = signal<boolean>(true);
  protected readonly photos = signal<ReadonlyArray<string>>([]);
  protected readonly activeTabNav = signal<'studio' | 'saved' | 'legal'>('studio');
  protected readonly activeModal = signal<'pro' | 'legal' | 'quota' | null>(null);

  protected onWelcomeCompleted(): void {
    this.showWelcomeScreen.set(false);
  }

  protected openWelcome(): void {
    this.showWelcomeScreen.set(true);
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

  protected onShareRequested(event: { title: string; text: string }): void {
    this.facade.share(event.title, event.text);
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

  protected onUpgradeRequested(): void {
    this.activeModal.set('pro');
  }

  protected openLegal(): void {
    this.activeModal.set('legal');
  }

  protected closeModal(): void {
    this.activeModal.set(null);
  }

  protected onCreateNewFromSaved(): void {
    this.activeTabNav.set('studio');
    this.facade.clearActive();
  }

  protected async onStartProTrial(): Promise<void> {
    await this.facade.activateProSubscription();
    this.closeModal();
  }
}
