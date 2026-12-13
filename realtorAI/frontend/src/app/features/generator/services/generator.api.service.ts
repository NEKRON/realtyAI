import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { GenerateListingRequestDto } from '../interfaces/generate-listing-request.dto';
import { GenerateListingResponseDto } from '../interfaces/generate-listing-response.dto';
import { UserQuotaInterface } from '../interfaces/user-quota.interface';
import { VerifyPhotoResponseDto } from '../interfaces/verify-photo-response.dto';

@Injectable({
  providedIn: 'root'
})
export class GeneratorApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'https://realtyai-production-9f1dff53.up.railway.app/api/v1';

  generateListing(payload: GenerateListingRequestDto): Observable<GenerateListingResponseDto> {
    return this.http.post<GenerateListingResponseDto>(`${this.baseUrl}/listings/generate`, payload);
  }

  verifyPhoto(photoBase64: string): Observable<VerifyPhotoResponseDto> {
    return this.http.post<VerifyPhotoResponseDto>(`${this.baseUrl}/photos/verify`, { photo_base64: photoBase64 });
  }

  getQuota(deviceId: string): Observable<UserQuotaInterface> {
    return this.http.get<UserQuotaInterface>(`${this.baseUrl}/user/quota?device_id=${encodeURIComponent(deviceId)}`);
  }

  subscribePro(deviceId: string): Observable<UserQuotaInterface> {
    return this.http.post<UserQuotaInterface>(`${this.baseUrl}/user/subscribe`, { device_id: deviceId });
  }

  deleteAccount(deviceId: string): Observable<{ status: string; message: string }> {
    return this.http.delete<{ status: string; message: string }>(`${this.baseUrl}/user/account?device_id=${encodeURIComponent(deviceId)}`);
  }
}
