const path = require('node:path');
const CopyPlugin = require('copy-webpack-plugin');

const source = path.resolve(__dirname, 'src');

module.exports = {
  context: source,
  entry: {
    index: './home.js',
    history: './history.js',
    gallery: './assets/js/gallery.js',
    afisha: './assets/js/afisha.js',
    booking: './assets/js/booking.js',
    location: './assets/js/location.js'
  },
  output: {
    path: path.resolve(__dirname, 'docs'),
    filename: 'bundles/[name].js',
    publicPath: './',
    clean: true
  },
  devtool: false,
  plugins: [
    new CopyPlugin({
      patterns: [{
        from: '**/*',
        info: { minimized: true },
        context: source,
        globOptions: {
          dot: true,
          ignore: ['**/*.js', '**/.DS_Store', '**/Thumbs.db']
        }
      }]
    })
  ],
  performance: {
    assetFilter: file => /\.(css|js)$/.test(file)
  }
};
