import { BcryptPasswordHasher } from '../../src/lib/bcryptPasswordHasher';

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher(4);

  it('produces a salted bcrypt hash instead of the plain password', async () => {
    const first = await hasher.hash('s3cret-pass');
    const second = await hasher.hash('s3cret-pass');

    expect(first).toMatch(/^\$2b\$04\$/);
    expect(first).not.toContain('s3cret-pass');
    expect(second).not.toBe(first);
  });

  it('accepts the right password and rejects a wrong one', async () => {
    const hash = await hasher.hash('s3cret-pass');

    await expect(hasher.matches('s3cret-pass', hash)).resolves.toBe(true);
    await expect(hasher.matches('wrong-pass', hash)).resolves.toBe(false);
  });

  it('uses a cost of 12 unless told otherwise', async () => {
    await expect(new BcryptPasswordHasher().hash('s3cret-pass')).resolves.toMatch(/^\$2b\$12\$/);
  });
});
