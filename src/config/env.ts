import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsUrl,
  Max,
  Min,
  ValidateIf,
  validateSync,
} from 'class-validator';

export class Env {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV: string = 'development';

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsUrl({ protocols: ['postgres', 'postgresql'], require_tld: false })
  DATABASE_URL!: string;

  /** Không bắt buộc khi dev/test để máy không có Docker vẫn chạy được. */
  @ValidateIf(
    (env: Env) => env.NODE_ENV === 'production' || env.REDIS_URL !== undefined,
  )
  @IsUrl({ protocols: ['redis', 'rediss'], require_tld: false })
  REDIS_URL?: string;
}

/** Thiếu hoặc sai biến môi trường thì app dừng ngay lúc khởi động. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const env = plainToInstance(Env, raw, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });
  const errors = validateSync(env);
  if (errors.length > 0) {
    // Chỉ in tên biến và lỗi, không in giá trị vì có thể chứa mật khẩu.
    const details = errors.map((e) =>
      Object.values(e.constraints ?? {}).join(', '),
    );
    throw new Error(`Biến môi trường không hợp lệ:\n- ${details.join('\n- ')}`);
  }
  return env;
}
