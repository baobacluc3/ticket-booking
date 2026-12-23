import { validateEnv } from './env';

const valid = {
  DATABASE_URL: 'postgres://user:secret@localhost:5433/db',
  REDIS_URL: 'redis://localhost:6380',
};

describe('validateEnv', () => {
  it('dùng giá trị mặc định và đổi PORT sang số', () => {
    expect(validateEnv(valid)).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
    });
    expect(validateEnv({ ...valid, PORT: '4000' }).PORT).toBe(4000);
  });

  it('báo lỗi khi thiếu DATABASE_URL', () => {
    expect(() => validateEnv({ REDIS_URL: valid.REDIS_URL })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('chỉ bắt buộc REDIS_URL trên production', () => {
    const { DATABASE_URL } = valid;
    expect(validateEnv({ DATABASE_URL }).REDIS_URL).toBeUndefined();
    expect(() => validateEnv({ DATABASE_URL, NODE_ENV: 'production' })).toThrow(
      /REDIS_URL/,
    );
  });

  it('không để lộ giá trị trong thông báo lỗi', () => {
    const url = 'mysql://user:secret@localhost/db';
    let message = '';
    try {
      validateEnv({ ...valid, DATABASE_URL: url });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain('DATABASE_URL');
    expect(message).not.toContain('secret');
  });
});
