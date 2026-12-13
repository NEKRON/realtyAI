import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { GeneratedListingInterface } from '../../interfaces/generated-listing.interface';
import { humanizeText } from '../../mappers/listing.mapper';

@Component({
  selector: 'app-history-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './history-drawer.component.html',
  styleUrl: './history-drawer.component.scss'
})
export class HistoryDrawerComponent {
  readonly history = input.required<ReadonlyArray<GeneratedListingInterface>>();
  readonly selectedId = input<string | null>(null);

  readonly itemSelected = output<GeneratedListingInterface>();
  readonly itemDeleted = output<string>();
  readonly createNewClicked = output<void>();

  readonly searchQuery = signal<string>('');

  readonly filteredHistory = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const list = this.history();
    if (!query) return list;
    return list.filter(item => {
      const title = this.getCleanTitle(item).toLowerCase();
      const features = item.detectedFeatures.join(' ').toLowerCase();
      return title.includes(query) || features.includes(query);
    });
  });

  getCleanTitle(item: GeneratedListingInterface): string {
    const raw = item.propertyTitle || item.variants.mlsStandard.title || 'Luxury Modern Residence';
    return humanizeText(raw);
  }

  getItemPhoto(item: GeneratedListingInterface, index: number): string {
    if (item.photoUrl) return item.photoUrl;
    return index % 2 === 0 ? 'assets/images/villa.jpg' : 'assets/images/penthouse.jpg';
  }

  formatDisplayDate(dateStr: string): string {
    if (!dateStr) return 'Recent';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr.substring(0, 10);
    }
  }

  onSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchQuery.set(val);
  }

  onSelect(item: GeneratedListingInterface): void {
    this.itemSelected.emit(item);
  }

  onDelete(event: Event, id: string): void {
    event.stopPropagation();
    this.itemDeleted.emit(id);
  }

  onCreateNew(): void {
    this.createNewClicked.emit();
  }
}
