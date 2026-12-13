import { computed, Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { AgentProfileInterface, DEFAULT_AGENT_PROFILE } from '../interfaces/agent-profile.interface';

@Injectable({
  providedIn: 'root'
})
export class AgentProfileService {
  private static readonly PROFILE_STORAGE_KEY = 'realtycopy_agent_profile';

  readonly #profile = signal<AgentProfileInterface>(DEFAULT_AGENT_PROFILE);
  readonly profile = this.#profile.asReadonly();

  readonly initials = computed(() => {
    const name = this.#profile().fullName.trim();
    if (!name) return 'AG';
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  });

  readonly hasContactDetails = computed(() => {
    const p = this.#profile();
    return Boolean(p.fullName.trim() || p.phone.trim() || p.email.trim());
  });

  constructor() {
    this.loadProfile();
  }

  private async loadProfile(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: AgentProfileService.PROFILE_STORAGE_KEY });
      if (value) {
        const parsed = JSON.parse(value) as Partial<AgentProfileInterface>;
        this.#profile.set(this.sanitizeProfile({ ...DEFAULT_AGENT_PROFILE, ...parsed }));
      }
    } catch {
      this.#profile.set(DEFAULT_AGENT_PROFILE);
    }
  }

  async saveProfile(raw: AgentProfileInterface): Promise<void> {
    const clean = this.sanitizeProfile(raw);
    this.#profile.set(clean);
    try {
      await Preferences.set({
        key: AgentProfileService.PROFILE_STORAGE_KEY,
        value: JSON.stringify(clean)
      });
    } catch {
      // Fallback en caso de almacenamiento restringido
    }
  }

  sanitizeProfile(raw: AgentProfileInterface): AgentProfileInterface {
    const stripUnsafe = (val: string, maxLen: number): string =>
      (val || '')
        .replace(/[<>`"'{}[\]]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLen);

    const cleanPhone = (raw.phone || '')
      .replace(/[^0-9+\-().\s]/g, '')
      .trim()
      .slice(0, 24);

    const cleanEmail = (raw.email || '')
      .replace(/[^a-zA-Z0-9@._+\-]/g, '')
      .trim()
      .slice(0, 80);

    return {
      fullName: stripUnsafe(raw.fullName, 50) || 'Agent',
      phone: cleanPhone,
      email: cleanEmail,
      city: stripUnsafe(raw.city, 50) || 'Miami & South Florida',
      includeInPosts: Boolean(raw.includeInPosts)
    };
  }
}
