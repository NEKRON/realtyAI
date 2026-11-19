import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

@Injectable({
  providedIn: 'root'
})
export class DeviceService {
  private static readonly DEVICE_ID_KEY = 'realtorcopy_device_id';
  private cachedDeviceId: string | null = null;

  async getDeviceId(): Promise<string> {
    if (this.cachedDeviceId) {
      return this.cachedDeviceId;
    }

    const { value } = await Preferences.get({ key: DeviceService.DEVICE_ID_KEY });
    if (value) {
      this.cachedDeviceId = value;
      return value;
    }

    const newId = `dev_${crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15)}`;
    await Preferences.set({ key: DeviceService.DEVICE_ID_KEY, value: newId });
    this.cachedDeviceId = newId;
    return newId;
  }

  async resetDeviceId(): Promise<string> {
    try {
      await Preferences.remove({ key: DeviceService.DEVICE_ID_KEY });
    } catch {
      // ignore
    }
    this.cachedDeviceId = null;
    return this.getDeviceId();
  }
}
