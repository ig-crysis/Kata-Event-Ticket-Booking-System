import type { Request, RequestHandler } from 'express';
import morgan from 'morgan';

/** Writes one line per request. Headers and bodies stay out, because they can hold secrets. */
export function requestLogger(): RequestHandler {
  return morgan<Request>(':method :url :status :response-time ms', {
    stream: { write: (line) => console.log(line.trimEnd()) },
    skip: (req) => req.originalUrl === '/api/health',
  });
}
