export interface VerifyPhotoResponseDto {
  readonly safe: boolean;
  readonly violation?: string;
  readonly message: string;
}
