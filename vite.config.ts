export default {
  base: './',
  build: {
    target: 'es2022',
    modulePreload: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'whiskerwatch-[hash].js',
        assetFileNames: '[name]-[hash][extname]'
      }
    }
  },
  plugins: [{
    name: 'offline-garden',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html: string) {
        // The self-contained classic bundle can also load from a local file URL.
        return html.replace(/<script type="module"/g, '<script defer').replace(/ crossorigin(?=[\s>])/g, '')
      }
    }
  }]
}
