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
  const win = new BrowserWindow({
    width: options.width || 1200,
    height: options.height || 800,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#F5F5F5',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    ...options
  })

  if (isDev) {
    win.loadURL(url || 'http://localhost:3500')
    win.webContents.openDevTools()
  } else {
    win.loadURL(url || `file://${path.join(staticPath, 'index.html')}`)
  }

  win.on('close', (event) => {
    event.preventDefault()
    win.hide()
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

// IPC 事件
ipcMain.on('window-minimize', () => mainWindow.minimize())
ipcMain.on('window-maximize', () => {
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
})
ipcMain.on('window-close', () => mainWindow.close())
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
  mainWindow = createWindow()

  ipcMain.on('show-context-menu', (event) => {
    const template = [
      { label: '返回', click: () => mainWindow.webContents.send('nav-action', 'back') },
      { label: '前进', click: () => mainWindow.webContents.send('nav-action', 'forward') },
      { label: '刷新', click: () => mainWindow.reload() },
      { type: 'separator' },
      { label: '复制', click: () => mainWindow.webContents.copy() },
      { label: '粘贴', click: () => mainWindow.webContents.paste() },
      { type: 'separator' },
      { label: '检查', click: () => mainWindow.webContents.openDevTools() }
    ]
    const menu = Menu.buildFromTemplate(template)
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win && !win.isDestroyed()) menu.popup(win)
  })

  createTray()
  globalShortcut.register('F12', () => mainWindow.webContents.openDevTools())
  globalShortcut.register('F5', () => mainWindow.reload())

  // 未配置发布源时跳过自动更新检查，避免启动即报错
  if (!isDev && autoUpdater.getFeedURL()) {
    autoUpdater.checkForUpdatesAndNotify().catch(() => {})
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // app.quit()
  }
})

app.on('before-quit', () => {
  globalShortcut.unregisterAll()
  mainWindow.removeAllListeners('close')
})

app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault()
    createWindow(navigationUrl, { width: 800, height: 600 })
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
