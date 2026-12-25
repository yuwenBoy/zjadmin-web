/* eslint-disable indent */
const { app, BrowserWindow, Menu, globalShortcut, ipcMain, dialog, Tray, nativeImage, shell } = require('electron')
const { autoUpdater } = require('electron-updater')
const path = require('path')
const Store = require('electron-store')
const sound = require('sound-play')
const store = new Store()

let mainWindow
let tray = null
let flashTimer = null
let isQuitting = false
const isDev = process.env.NODE_ENV === 'development'

// 打包后 dist/** 被封进 app.asar，必须用 app.getAppPath() 才能解析到 asar 内部路径
const appPath = app.getAppPath()

// 后端地址：构建期由 .env.electron 的 VUE_APP_URL 注入，打包时由 vue.config.js 写入 dist/app-config.json
let apiOrigin = 'http://127.0.0.1:9000'
try {
  const cfgPath = isDev
    ? path.join(process.cwd(), 'dist', 'app-config.json')
    : path.join(appPath, 'dist', 'app-config.json')
  const cfg = JSON.parse(require('fs').readFileSync(cfgPath, 'utf8'))
  if (cfg && cfg.apiOrigin) apiOrigin = cfg.apiOrigin
} catch (e) {
  console.log('未找到 app-config.json，使用默认后端地址', e.message)
}

// 打包后 public/ 会被复制进 dist/，所以生产环境从 dist 下读图标和提示音
const staticPath = isDev
  ? path.join(process.cwd(), 'public')
  : path.join(appPath, 'dist')

const normalIcon = nativeImage.createFromPath(path.join(staticPath, 'icons', 'tray-icon.png'))
const emptyIcon = nativeImage.createFromPath(path.join(staticPath, 'icons', 'empty-icon.png'))

// ✅ 声音类型映射
const soundMap = {
  message: 'msg.mp3',
  newOrder: 'new-order.mp3',
  orderTimeout: 'timeout.mp3',
  call: 'call.mp3',
  warning: 'warning.mp3',
  success: 'success.mp3'
}

// ✅ 全局音频锁：防止连续播放导致声音消失
let isPlaying = false

// 创建窗口
function createWindow(url = null, options = {}) {
  const { maximized = false, closeToTray = false, openDevTools, ...winOptions } = options
  const win = new BrowserWindow({
    width: winOptions.width || 1200,
    height: winOptions.height || 800,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#F5F5F5',
    show: false,
    ...winOptions,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      ...(winOptions.webPreferences || {})
    }
  })

  // 等首帧渲染完成后再最大化并显示，避免加载前 maximize 导致首屏空白
  let shown = false
  const showWindow = () => {
    if (shown || win.isDestroyed()) return
    shown = true
    if (maximized) {
      win.maximize()
    }
    win.show()
  }
  win.once('ready-to-show', showWindow)
  // 兜底：ready-to-show 未触发时加载完成仍显示窗口
  win.webContents.once('did-finish-load', showWindow)
  setTimeout(() => {
    if (!shown) showWindow()
  }, 3000)

  const targetUrl = isDev ? url || 'http://127.0.0.1:3500' : url

  if (targetUrl) {
    const load = () => {
      if (win.isDestroyed()) return
      win.loadURL(targetUrl).catch(() => {})
    }
    // 开发模式下 dev server 可能尚未就绪，加载失败时自动重试，避免停留在空白页
    win.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      // -3 为主动中断（重定向/刷新），忽略
      if (errorCode === -3 || !isMainFrame) return
      if (targetUrl.indexOf('http') === 0 && !win.isDestroyed()) {
        setTimeout(load, 800)
      }
    })
    load()
  } else {
    win.loadFile(path.join(staticPath, 'index.html'))
  }

  if (isDev && openDevTools) {
    win.webContents.openDevTools({ mode: 'detach' })
  }

  win.on('close', (event) => {
    if (closeToTray && !isQuitting) {
      event.preventDefault()
      win.hide()
    }
  })

  win.on('maximize', () => {
    if (!win.isDestroyed()) win.webContents.send('window-maximized')
  })
  win.on('unmaximize', () => {
    if (!win.isDestroyed()) win.webContents.send('window-unmaximized')
  })

  return win
}

// 创建托盘
function createTray() {
  try {
    tray = new Tray(normalIcon.resize({ width: 16, height: 16 }))
    tray.setToolTip('商家版')
    const contextMenu = Menu.buildFromTemplate([
      {
        label: '显示',
        click: () => {
          mainWindow.show()
          mainWindow.focus()
        }
      },
      {
        label: '退出',
        click: () => {
          app.quit()
        }
      }
    ])
    tray.setContextMenu(contextMenu)
    tray.on('click', () => {
      mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show()
    })
  } catch (error) {
    console.error('托盘创建失败:', error.message)
  }
}

// 开始闪烁
function startFlash() {
  if (flashTimer) return
  let toggle = false
  flashTimer = setInterval(() => {
    tray.setImage(toggle ? emptyIcon : normalIcon)
    toggle = !toggle
  }, 500)
}

// 停止闪烁
function stopFlash() {
  if (!flashTimer) return
  clearInterval(flashTimer)
  flashTimer = null
  tray.setImage(normalIcon)
}

// =========================
// ✅ 修复：稳定播放声音（永远不会断）
// =========================
async function playSound(type) {
  try {
    if (isPlaying) {
      setTimeout(() => playSound(type), 300)
      return
    }

    isPlaying = true
    const fileName = soundMap[type] || 'msg.mp3'
    const soundPath = path.join(staticPath, 'sounds', fileName)

    await sound.play(soundPath)

    setTimeout(() => {
      isPlaying = false
    }, 800)
  } catch (err) {
    console.error('❌ 声音播放失败', err)
    shell.beep()
    isPlaying = false
  }
}

// 监听通知
ipcMain.on('notify', (event, type) => {
  console.log('📢 收到通知:', type)

  startFlash()
  setTimeout(stopFlash, 3000)
  playSound(type)
})

// IPC 事件：优先操作触发事件的当前窗口，避免子窗口按钮误控主窗口
function getEventWindow(event) {
  return BrowserWindow.fromWebContents(event.sender) || mainWindow
}
ipcMain.on('window-minimize', (event) => {
  const w = getEventWindow(event)
  if (w) w.minimize()
})
ipcMain.on('window-maximize', (event) => {
  const w = getEventWindow(event)
  if (w) w.isMaximized() ? w.unmaximize() : w.maximize()
})
ipcMain.on('window-close', (event) => {
  const w = getEventWindow(event)
  if (w) w.close()
})
ipcMain.handle('window-is-maximized', (event) => {
  const w = getEventWindow(event)
  return w ? w.isMaximized() : false
})
ipcMain.on('quit-app', () => app.quit())
ipcMain.on('open-devtools', (event) => {
  BrowserWindow.fromWebContents(event.sender).webContents.openDevTools()
})

// Token 管理
ipcMain.on('get-api-base', (event) => {
  event.returnValue = apiOrigin
})

ipcMain.handle('get-auth-config', () => {
  return {
    apiBase: apiOrigin,
    token: store.get('authToken') || ''
  }
})

ipcMain.handle('set-auth-token', async(event, token) => {
  try {
    store.set('authToken', token)
    return { success: true, token }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('remove-auth-token', () => {
  try {
    store.delete('authToken')
    return { success: true }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

// 设置应用名称（修复通知标题显示为 electron.app.Electron 的问题）
app.setAppUserModelId('com.zjadmin.merchant')
app.name = '商家版'

// 应用启动
app.whenReady().then(() => {
  mainWindow = createWindow(null, { closeToTray: true, maximized: true, openDevTools: true })

  ipcMain.on('show-context-menu', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win || win.isDestroyed()) return
    const template = [
      { label: '返回', click: () => win.webContents.canGoBack() && win.webContents.goBack() },
      { label: '前进', click: () => win.webContents.canGoForward() && win.webContents.goForward() },
      { label: '刷新', click: () => win.reload() },
      { type: 'separator' },
      { label: '复制', click: () => win.webContents.copy() },
      { label: '粘贴', click: () => win.webContents.paste() },
      { type: 'separator' },
      { label: '检查', click: () => win.webContents.openDevTools({ mode: 'detach' }) }
    ]
    const menu = Menu.buildFromTemplate(template)
    menu.popup(win)
  })

  createTray()
  globalShortcut.register('F12', () => {
    const focused = BrowserWindow.getFocusedWindow()
    if (focused) focused.webContents.openDevTools({ mode: 'detach' })
  })
  globalShortcut.register('F5', () => {
    const focused = BrowserWindow.getFocusedWindow()
    if (focused) focused.reload()
  })

  // 未配置发布源时跳过自动更新检查，避免启动即报错
  if (!isDev && autoUpdater.getFeedURL()) {
    autoUpdater.checkForUpdatesAndNotify().catch(() => {})
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow(null, { closeToTray: true, maximized: true, openDevTools: true })
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // app.quit()
  }
})

app.on('before-quit', () => {
  isQuitting = true
  globalShortcut.unregisterAll()
  BrowserWindow.getAllWindows().forEach((w) => w.removeAllListeners('close'))
})

app.on('web-contents-created', (event, contents) => {
  // Electron 14+ 已移除 new-window 事件，改用 setWindowOpenHandler 拦截 window.open
  contents.setWindowOpenHandler(({ url: navigationUrl }) => {
    // 拦截所有子窗口默认创建，统一由 createWindow 以最大化（全屏）窗口打开
    if (navigationUrl && (navigationUrl.startsWith('http') || navigationUrl.startsWith('file'))) {
      createWindow(navigationUrl, {
        width: 1280,
        height: 800,
        maximized: true,
        closeToTray: false,
        openDevTools: false
      })
    }
    return { action: 'deny' }
  })
})

// 自动更新
autoUpdater.on('update-downloaded', () => {
  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: '更新提示',
    message: '新版本已下载完成，重启应用后生效',
    buttons: ['立即重启', '稍后']
  }).then(result => {
    if (result.response === 0) autoUpdater.quitAndInstall()
  })
})
