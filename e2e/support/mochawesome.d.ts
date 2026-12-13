declare module 'mochawesome/addContext.js' {
  export default function addContext(
    test: Mocha.Context,
    context: string | { title: string; value: unknown },
  ): void;
}
