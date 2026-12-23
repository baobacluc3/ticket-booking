/** Test xóa sạch database, nên chỉ chấp nhận database có tên kết thúc bằng _test. */
export function assertTestDatabase(url: string) {
  const name = new URL(url).pathname.slice(1);
  if (!name.endsWith('_test')) {
    throw new Error(
      `TEST_DATABASE_URL đang trỏ tới "${name}". Tên phải kết thúc bằng _test vì test sẽ xóa sạch database đó.`,
    );
  }
}
