export interface Config {
  port: number;
  jwt: { secret: string; expiresIn: string };
}

export function loadConfig(_env: NodeJS.ProcessEnv): Config {
  throw new Error('Not implemented');
}
