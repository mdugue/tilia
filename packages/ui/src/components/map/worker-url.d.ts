// Vite: bundle the file as a worker and hand back its URL.
declare module "*?worker&url" {
  const url: string;
  export default url;
}
