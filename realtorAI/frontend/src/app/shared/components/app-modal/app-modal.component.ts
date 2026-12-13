import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-modal.component.html',
  styleUrl: './app-modal.component.scss'
})
export class AppModalComponent {
  readonly isOpen = input.required<boolean>();
  readonly title = input<string>('');
  readonly subtitle = input<string>('');

  readonly closeRequested = output<void>();

  onClose(): void {
    this.closeRequested.emit();
  }
}
