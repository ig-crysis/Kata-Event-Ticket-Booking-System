import { readApiUrl } from './apiUrl';

describe('VITE_API_URL', () => {
  it.each(['http://localhost:4000/api', 'https://tickets-api.example.com/api'])(
    'can be %s',
    (url) => {
      expect(readApiUrl(url)).toBe(url);
    },
  );

  it('may have a slash at the end', () => {
    expect(readApiUrl('https://tickets-api.example.com/api/')).toBe(
      'https://tickets-api.example.com/api',
    );
  });

  it.each([undefined, '', ' '])('is required (%j)', (value) => {
    expect(() => readApiUrl(value)).toThrow('VITE_API_URL is required');
  });

  it.each([
    'https://tickets-api.example.com',
    'tickets-api.example.com/api',
    '/api',
    'ftp://tickets-api.example.com/api',
    'https://tickets-api.example.com/api?x=1',
  ])('cannot be %s', (value) => {
    expect(() => readApiUrl(value)).toThrow(
      `VITE_API_URL must be a web address that ends with /api, but is "${value}"`,
    );
  });
});
