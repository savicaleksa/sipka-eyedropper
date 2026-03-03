chrome.action.onClicked.addListener(async (tab): Promise<void> => {
  if (!tab.id) {
    return;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'START_PICKING' });
  } catch (error) {
    console.error('Failed to start color picking:', error);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'CAPTURE_SCREEN') {
    chrome.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
      const tab = tabs[0];
      if (tab?.id) {
        chrome.tabs.captureVisibleTab(tab.id, { format: 'png' }).then((screenshot) => {
          sendResponse({ screenshot });
        }).catch(() => {
          sendResponse({});
        });
      } else {
        sendResponse({});
      }
    });
    return true;
  }
  return false;
});
