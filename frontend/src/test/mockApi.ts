type Answer = () => Response | Promise<Response>;

/**
 * Answers the given requests, such as 'POST /events/e1/book'. All others never get an answer. Returns
 * the requests that were sent.
 */
export function mockApi(answers: Record<string, Answer>) {
  const requests: { route: string; body: unknown }[] = [];
  vi.stubGlobal('fetch', async (url: string, { method, body }: RequestInit) => {
    const route = `${method} ${new URL(url).pathname.replace('/api', '')}`;
    requests.push({ route, body: body && JSON.parse(String(body)) });
    return answers[route]?.() ?? new Promise<Response>(() => undefined);
  });
  return requests;
}

export const noAnswer: Answer = () => Promise.reject(new TypeError('Failed to fetch'));
