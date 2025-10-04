const { entrypoints } = require("uxp")
const { localFileSystem } = require("uxp").storage
const { app, core, action } = require("photoshop")


const KEY_FOLDER_TOKEN = 'saveFolderToken'


async function pickFolder() {
  const folder = await localFileSystem.getFolder() // this shows a dialog
  const token = await localFileSystem.createPersistentToken(folder)
  localStorage.setItem(KEY_FOLDER_TOKEN, token)

  return folder
}

async function getFolder() {
  const token = localStorage.getItem(KEY_FOLDER_TOKEN)

  if (token) {
    return await localFileSystem.getEntryForPersistentToken(token)
  } else {
    return null
  }
}

async function savePng(executionContext, info) {
  const doc = app.activeDocument
  if (!doc) { return }

  const folder = (await getFolder()) ?? (await pickFolder())

  // Choose the target path:
  const now = new Date().toISOString().replace(/:/g, '-')
  const basename = doc.title.slice(0, doc.title.lastIndexOf('.'))
  const filename = `${now}_${basename}.png`

  // Create the File entry (fail if it already exists):
  const file = await folder.createFile(filename)

  // Save the document as PNG with default options:
  await core.executeAsModal(async () => {
    console.log(`Saving ${filename}`)
    await doc.saveAs.png(file)
  })
}


function asCommand(f) {
  return async function() {
    await action.recordAction({ name: `Instantly Save PNG: ${f.name}`, methodName: 'savePng' }, {})

    try {
      console.log(`[${f.name}] running`)
      await f()
      console.log(`[${f.name}] success`)
    } catch (err) {
      console.error(`[${f.name}] failure`, err)
    }
  }
}


entrypoints.setup({
  commands: {
    savePng: asCommand(savePng),
    pickFolder: asCommand(pickFolder)
  }
})

window.savePng = savePng
window.pickFolder = pickFolder