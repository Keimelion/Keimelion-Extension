// Vite's `?raw` suffix imports a file as a string: tests use it for HTML fixtures.
declare module '*.html?raw' {
  const content: string
  export default content
}
