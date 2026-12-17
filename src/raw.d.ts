/** `import text from './file.md?raw'` gives the file's text (see next.config.ts). */
declare module '*?raw' {
  const text: string;
  export default text;
}
