// Points expo-updates at this project's EAS Update URL, using the project ID
// that `eas init` wrote into app.json. Prints "changed" if app.json changed.
const fs = require('fs')
const path = require('path')

const file = path.join(__dirname, '..', 'app.json')
const config = JSON.parse(fs.readFileSync(file, 'utf8'))
const expo = config.expo
const projectId = expo.extra && expo.extra.eas && expo.extra.eas.projectId
if (!projectId) {
  console.error('No EAS project ID in app.json yet; run `eas init` first.')
  process.exit(1)
}

const url = `https://u.expo.dev/${projectId}`
expo.updates = expo.updates || {}
if (expo.updates.url === url) {
  console.log('unchanged')
} else {
  expo.updates.url = url
  fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n')
  console.log('changed')
}
