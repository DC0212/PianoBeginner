const { app, BrowserWindow, ipcMain, nativeTheme } = require('electron')
const path = require('path')

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1240,
    height: 800,
    minWidth: 980,
    minHeight: 680,
    backgroundColor: '#f7f4ee',
    title: '琴阶起步',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  })

  const devServerUrl = process.env.VITE_DEV_SERVER_URL
  if (devServerUrl) {
    win.loadURL(devServerUrl)
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }
}

ipcMain.on('window:set-mini-mode', (event, enabled) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) return
  if (enabled) {
    win.normalBounds = win.getBounds()
    win.setMinimumSize(370, 560)
    win.setSize(390, 620, true)
    win.setAlwaysOnTop(true)
    win.setResizable(false)
    win.center()
  } else {
    win.setAlwaysOnTop(false)
    win.setResizable(true)
    win.setMinimumSize(980, 680)
    if (win.normalBounds) win.setBounds(win.normalBounds, true)
  }
})

app.whenReady().then(() => {
  nativeTheme.themeSource = 'light'
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
