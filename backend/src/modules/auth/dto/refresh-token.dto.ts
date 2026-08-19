import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @IsNotEmpty({ message: 'Refresh token tidak boleh kosong' })
  @IsString()
  refreshToken: string;
}
