import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';

@Component({
  selector: 'app-welcome-screen',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './welcome-screen.component.html',
  styleUrl: './welcome-screen.component.scss'
})
export class WelcomeScreenComponent {
  readonly getStartedClicked = output<void>();

  readonly activeDot = signal<number>(0);
  readonly isExiting = signal<boolean>(false);

  onGetStarted(): void {
    this.isExiting.set(true);
    setTimeout(() => {
      this.getStartedClicked.emit();
    }, 400);
  }
}
