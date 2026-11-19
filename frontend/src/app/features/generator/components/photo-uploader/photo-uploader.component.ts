import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

@Component({
  selector: 'app-photo-uploader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './photo-uploader.component.html',
  styleUrl: './photo-uploader.component.scss'
})
export class PhotoUploaderComponent {
  readonly maxPhotos = input<number>(5);
  readonly currentPhotos = input<ReadonlyArray<string>>([]);
  readonly isVerifying = input<boolean>(false);

  readonly photoSelected = output<{ dataUrl: string; fileName?: string }>();
  readonly photoRemoved = output<number>();

  readonly isProcessing = signal<boolean>(false);

  async onAddPhoto(): Promise<void> {
    if (this.currentPhotos().length >= this.maxPhotos() || this.isVerifying() || this.isProcessing()) {
      return;
    }

    this.isProcessing.set(true);

    try {
      const image = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt,
        width: 1280,
        height: 1280
      });

      if (image.dataUrl) {
        this.photoSelected.emit({ dataUrl: image.dataUrl });
      }
    } catch {
      // Si el usuario cancela o no hay cámara disponible, ignorar suavemente
    } finally {
      this.isProcessing.set(false);
    }
  }

  onFileFallback(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (!target.files || target.files.length === 0 || this.isVerifying() || this.isProcessing()) return;

    const file = target.files[0];
    const fileName = file.name;
    this.isProcessing.set(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (dataUrl) {
        this.photoSelected.emit({ dataUrl, fileName });
      }
      this.isProcessing.set(false);
    };
    reader.readAsDataURL(file);
    target.value = '';
  }

  onRemovePhoto(index: number): void {
    this.photoRemoved.emit(index);
  }
}
