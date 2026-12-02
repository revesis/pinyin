const fs = require('fs');
const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

class CopyPublicPlugin {
  constructor(srcDir, destDir) {
    this.srcDir = srcDir;
    this.destDir = destDir;
  }

  apply(compiler) {
    compiler.hooks.afterEmit.tap('CopyPublicPlugin', () => {
      if (fs.existsSync(this.srcDir)) {
        fs.cpSync(this.srcDir, this.destDir, { recursive: true });
      }
    });
  }
}

module.exports = {
  mode: 'production',
  entry: './src/index.js',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'assets/app.[contenthash:8].js',
    chunkFilename: 'assets/[name].[contenthash:8].js',
    publicPath: '/',
    clean: true,
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: 'babel-loader',
      },
      {
        test: /\.css$/,
        use: [
          MiniCssExtractPlugin.loader,
          { loader: 'css-loader', options: { importLoaders: 1 } },
          'postcss-loader',
        ],
      },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './src/index.html',
      inject: 'body',
      minify: {
        collapseWhitespace: true,
        removeComments: true,
        minifyCSS: false,
        minifyJS: false,
      },
    }),
    new MiniCssExtractPlugin({ filename: 'assets/styles.[contenthash:8].css' }),
    new CopyPublicPlugin(
      path.resolve(__dirname, 'public'),
      path.resolve(__dirname, 'dist')
    ),
  ],
};
