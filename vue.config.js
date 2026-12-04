'use strict'
const path = require('path')
const defaultSettings = require('./src/settings.js')
function resolve(dir) {
  return path.join(__dirname, dir)
}

console.log(`项目当前环境:${process.env.NODE_ENV}`)
const system_name = defaultSettings.title

// Electron 主进程要读后端地址，写成独立文件供打包后读取
const AppConfigPlugin = {
  apply(compiler) {
    compiler.hooks.emit.tapAsync('AppConfigPlugin', (compilation, cb) => {
      const content = JSON.stringify({
        apiOrigin: (process.env.VUE_APP_URL || 'http://127.0.0.1:9000').replace(/\/+$/, ''),
        apiPrefix: process.env.VUE_APP_BASEURL || 'basic-api'
      })
      const { RawSource } = require('webpack-sources')
      compilation.assets['app-config.json'] = new RawSource(content)
      cb()
    })
  }
}

module.exports = {
  publicPath: './',
  outputDir: 'dist',
  assetsDir: 'static',
  devServer: {
    host: '127.0.0.1',
    port: 3500,
    open: false,
    proxy: {
      [`/${process.env.VUE_APP_BASEURL}`]: {
        target: process.env.VUE_APP_URL, // 请求本地 需要jxxqz后端项目
        ws: true
      }
    },
    hot: false,
    inline: false // ← 禁用 inline 模式
  },
  configureWebpack: {
    // provide the app's title in webpack's name field, so that
    // it can be accessed in index.html to inject the correct title.
    name: system_name,
    plugins: [AppConfigPlugin],
    resolve: {
      alias: {
        '@': resolve('src'),
        '@crud': resolve('src/components/Crud')
      }
    },
    // 代码分割
    optimization: {
      splitChunks: {
        chunks: 'all',
        cacheGroups: {
          vendor: {
            name: 'vendor',
            test: /[\\/]node_modules[\\/]/,
            priority: 10,
            chunks: 'initial' // 只打包初始时依赖的第三方
          },
          common: {
            name: 'common',
            minChunks: 2,
            priority: 5,
            reuseExistingChunk: true
          }
        }
      }
    }
  },
  pluginOptions: {
    electronBuilder: {
      preload: path.join(__dirname, 'preload.js'),
      mainProcessFile: 'main.js'
      // 额外复制 preload 文件
      // builderOptions: {
      //   extraResources: [
      //     {
      //       from: 'preload.js',
      //       to: 'preload.js'
      //     }
      //   ]
      // }
    }
  },
  chainWebpack(config) {
    // config.plugins.delete('preload') // TODO: need test
    config.plugins.delete('prefetch') // TODO: need test
    // config.entry('main').add('babel-polyfill')
    // set svg-sprite-loader
    config.module
      .rule('svg')
      .exclude.add(resolve('src/assets/icons'))
      .end()
    config.module
      .rule('vue')
      .use('vue-loader')
      .loader('vue-loader')
      .tap(options => {
        options.compilerOptions.preserveWhitespace = true
        return options
      })
      .end()
    config.module
      .rule('icons')
      .test(/\.svg$/)
      .include.add(resolve('src/assets/icons'))
      .end()
      .use('svg-sprite-loader')
      .loader('svg-sprite-loader')
      .options({
        symbolId: 'icon-[name]'
      })
      .end()
      // 生产环境移除所有 HMR 相关代码
    if (process.env.NODE_ENV === 'production') {
      config.plugins.delete('hmr')
    }
  },
  transpileDependencies: []
}
