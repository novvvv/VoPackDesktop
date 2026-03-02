const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');

module.exports = {
  mode: 'development',
  entry: './src/renderer.jsx',
  target: 'electron-renderer',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'renderer.js'
  },
  module: {
    rules: [
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: ['@babel/preset-react']
          }
        }
      }
    ]
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './index.html',
      filename: 'index.html'
    }),
    new CopyWebpackPlugin({
      patterns: [
        { from: 'styles.css', to: 'styles.css' },
        { from: 'styles/colors.css', to: 'styles/colors.css' },
        { from: 'styles/csvStatus.css', to: 'styles/csvStatus.css' },
        { from: 'styles/dashboard.css', to: 'styles/dashboard.css' },
        { from: 'styles/weeklyStreak.css', to: 'styles/weeklyStreak.css' },
        { from: 'styles/rightSidebar.css', to: 'styles/rightSidebar.css' },
        { from: 'styles/studyCandleChart.css', to: 'styles/studyCandleChart.css' },
        { from: 'styles/gameMode.css', to: 'styles/gameMode.css' },
        { from: 'styles/quickAdd.css', to: 'styles/quickAdd.css' },
        { from: 'assets', to: 'assets', noErrorOnMissing: true }
      ]
    })
  ],
  resolve: {
    extensions: ['.js', '.jsx']
  },
  externals: {
    'electron': 'commonjs electron'
  }
};

