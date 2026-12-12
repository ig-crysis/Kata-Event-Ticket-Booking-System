import express from 'express';
import request from 'supertest';

import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../src/errors/AppError';
import { errorHandler } from '../../src/middleware/errorHandler';

/** A tiny app whose only route fails with the given error. */
function appThatThrows(error: unknown) {
  const app = express();
  app.get('/', () => {
    throw error;
  });
  app.use(errorHandler);
  return app;
}

describe('errorHandler', () => {
  describe('with an AppError', () => {
    it.each([
      [ValidationError, 400, 'VALIDATION_ERROR'],
      [UnauthorizedError, 401, 'UNAUTHORIZED'],
      [ForbiddenError, 403, 'FORBIDDEN'],
      [NotFoundError, 404, 'NOT_FOUND'],
      [ConflictError, 409, 'CONFLICT'],
    ])('maps %p to status %i and code %s', async (ErrorClass, status, code) => {
      const response = await request(appThatThrows(new ErrorClass('Something is wrong'))).get('/');

      expect(response.status).toBe(status);
      expect(response.body).toEqual({ error: { code, message: 'Something is wrong' } });
    });

    it('uses a more specific code when one is given', async () => {
      const error = new ConflictError('Code already used', { code: 'EVENT_CODE_TAKEN' });

      const response = await request(appThatThrows(error)).get('/');

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EVENT_CODE_TAKEN');
    });

    it('includes the details when there are any', async () => {
      const details = [{ field: 'email', message: 'Invalid email' }];
      const error = new ValidationError('Invalid request', { details });

      const response = await request(appThatThrows(error)).get('/');

      expect(response.status).toBe(400);
      expect(response.body.error.details).toEqual(details);
    });
  });

  it('answers 400 BAD_REQUEST when Express cannot decode the URL', async () => {
    const app = express();
    app.get('/events/:id', (_req, res) => {
      res.json({});
    });
    app.use(errorHandler);

    const response = await request(app).get('/events/%');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: { code: 'BAD_REQUEST', message: 'The request could not be read' },
    });
  });

  describe('with an unexpected error', () => {
    let logged: jest.SpyInstance;

    beforeEach(() => {
      logged = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
      logged.mockRestore();
    });

    it('answers a generic 500 without leaking the message or stack trace', async () => {
      const error = new Error('connection to 10.0.0.5 refused');

      const response = await request(appThatThrows(error)).get('/');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
      });
      expect(response.text).not.toContain('10.0.0.5');
      expect(response.text).not.toContain('errorHandler.test');
    });

    it('logs the original error on the server', async () => {
      const error = new Error('connection to 10.0.0.5 refused');

      await request(appThatThrows(error)).get('/');

      expect(logged).toHaveBeenCalledWith(error);
    });
  });
});
