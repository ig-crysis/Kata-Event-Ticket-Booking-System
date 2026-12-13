import { validateLogin, validateRegistration } from './validation';

const account = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  password: 'a password',
  confirmPassword: 'a password',
};

describe('validateRegistration', () => {
  it('accepts a complete account', () => {
    expect(validateRegistration(account)).toEqual({});
  });

  it('asks for everything that is missing', () => {
    const empty = { name: '', email: '', password: '', confirmPassword: '' };

    expect(validateRegistration(empty)).toEqual({
      name: 'Name is required',
      email: 'Email is required',
      password: 'Password is required',
      confirmPassword: 'Repeat the password',
    });
  });

  it.each([
    ['   ', 'Name is required'],
    ['a'.repeat(101), 'Name is too long'],
    [`  ${'a'.repeat(100)}  `, undefined],
  ])('checks the name "%s"', (name, message) => {
    expect(validateRegistration({ ...account, name }).name).toBe(message);
  });

  it.each([
    'asha',
    'asha@example',
    'asha@@example.com',
    'a..b@example.com',
    'asha rao@example.com',
  ])('refuses the email %s', (email) => {
    expect(validateRegistration({ ...account, email })).toEqual({ email: 'Email is not valid' });
  });

  it.each([' asha@example.com ', 'Asha.Rao+tickets@mail.example.co.in'])(
    'accepts the email "%s"',
    (email) => {
      expect(validateRegistration({ ...account, email })).toEqual({});
    },
  );

  it.each([
    ['7 characters', 'a'.repeat(7), 'Password must have at least 8 characters'],
    ['8 characters', 'a'.repeat(8), undefined],
    ['only spaces', ' '.repeat(8), undefined],
    ['72 bytes', 'a'.repeat(72), undefined],
    ['73 bytes', 'a'.repeat(73), 'Password is too long'],
    ['25 characters of 3 bytes', '€'.repeat(25), 'Password is too long'],
  ])('checks a password of %s', (_description, password, message) => {
    const errors = validateRegistration({ ...account, password, confirmPassword: password });

    expect(errors).toEqual(message ? { password: message } : {});
  });

  it('refuses two different passwords', () => {
    expect(validateRegistration({ ...account, confirmPassword: 'A password' })).toEqual({
      confirmPassword: 'The passwords do not match',
    });
  });
});

describe('validateLogin', () => {
  it('only asks for both values', () => {
    expect(validateLogin({ email: ' ', password: '' })).toEqual({
      email: 'Email is required',
      password: 'Password is required',
    });
    expect(validateLogin({ email: 'asha', password: 'x' })).toEqual({});
  });
});
