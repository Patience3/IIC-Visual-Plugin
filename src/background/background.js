async function inject(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js'],
    })
    chrome.action.setBadgeText({ text: '' })
    chrome.action.setTitle({ title: 'Open classroom access tools' })
  } catch {
    chrome.action.setBadgeBackgroundColor({ color: '#92400e' })
    chrome.action.setBadgeText({ text: '!' })
    chrome.action.setTitle({
      title: "Classroom access can't run on this page. Open a normal web page.",
    })
  }
}

chrome.action.onClicked.addListener((tab) => {
  if (tab.id != null) void inject(tab.id)
})

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'toggle-toolbar') return
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const id = tabs[0]?.id
    if (id != null) void inject(id)
  })
})
