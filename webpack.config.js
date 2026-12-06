// @ts-check
const path = require('path');
const fs = require('node:fs');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const { InjectManifest } = require('workbox-webpack-plugin');

/** @type {(env: unknown, argv: { mode?: string }) => import('webpack').Configuration} */
module.exports = (_env, argv) => {
  const isProd = argv.mode === 'production';
  const styleLoader = isProd ? MiniCssExtractPlugin.loader : 'style-loader';

  return {
    entry: './src/app/index.ts',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: isProd ? 'assets/[name].[contenthash:8].js' : 'assets/[name].js',
      assetModuleFilename: 'assets/[name].[contenthash:8][ext]',
      publicPath: 'auto', // сборка открывается и с сервера, и из папки dist
      clean: true,
    },
    resolve: { extensions: ['.tsx', '.ts', '.js'], alias: { '@': path.resolve(__dirname, 'src') } },
    module: {
      rules: [
        { test: /\.tsx?$/, exclude: /node_modules/, use: 'ts-loader' },
        {
          test: /\.s?css$/,
          oneOf: [
            {
              test: /\.module\.scss$/,
              use: [
                styleLoader,
                {
                  loader: 'css-loader',
                  options: { modules: { namedExport: false, exportLocalsConvention: 'as-is', localIdentName: '[local][hash:hex:6]' } },
                },
                'sass-loader',
              ],
            },
            { test: /\.scss$/, use: [styleLoader, 'css-loader', 'sass-loader'] },
            { use: [styleLoader, 'css-loader'] },
          ],
        },
        {
          test: /maplibre-gl-worker\.mjs$/,
          type: 'asset/resource',
          generator: { filename: 'assets/mapWorker.[contenthash:8][ext]' },
        },
        { test: /\.(woff2?|ttf|svg|png|jpe?g|ico)$/i, type: 'asset/resource' },
      ],
    },
    plugins: [
      new HtmlWebpackPlugin({ template: './public/index.html' }),
      {
        apply(compiler) {
          compiler.hooks.thisCompilation.tap('PwaAssets', (compilation) => {
            compilation.hooks.processAssets.tap({
              name: 'PwaAssets', stage: compiler.webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL,
            }, () => {
              for (const name of ['manifest.webmanifest', 'pwa-192.png', 'pwa-512.png']) {
                const filename = path.join(__dirname, 'public', name);
                compilation.fileDependencies.add(filename);
                compilation.emitAsset(name, new compiler.webpack.sources.RawSource(fs.readFileSync(filename)));
              }
            });
          });
        },
      },

      new InjectManifest({
        swSrc: './src/app/serviceWorker.js',
        swDest: 'sw.js',
        exclude: [/\.map$/, /hot-update/],
        maximumFileSizeToCacheInBytes: (isProd ? 8 : 16) * 1024 * 1024,
      }),
      ...(isProd ? [new MiniCssExtractPlugin({ filename: 'assets/[name].[contenthash:8].css' })] : []),
    ],
    devtool: isProd ? 'source-map' : 'eval-cheap-module-source-map',
    devServer: {
      host: '127.0.0.1',
      port: 3000,
      proxy: [
        {
          context: ['/api'],
          target: 'http://127.0.0.1:8000',
        },
      ],
      open: ['http://localhost:3000'],
      hot: true,
      historyApiFallback: true,
      client: { overlay: { errors: true, warnings: false } },
    },
    performance: { hints: false },
  };
};
