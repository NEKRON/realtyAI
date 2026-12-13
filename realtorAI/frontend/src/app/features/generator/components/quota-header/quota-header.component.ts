import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-quota-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quota-header.component.html',
  styleUrl: './quota-header.component.scss'
})
export class QuotaHeaderComponent {
  readonly credits = input.required<number>();
  readonly isPremium = input<boolean>(false);
  readonly agentName = input<string>('Agent');
  readonly agentInitials = input<string>('AG');
  readonly agentCity = input<string>('Miami & South Florida');

  readonly upgradeClicked = output<void>();
  readonly profileClicked = output<void>();

  protected onUpgrade(): void {
    this.upgradeClicked.emit();
  }

  protected onProfile(): void {
    this.profileClicked.emit();
  }
}
