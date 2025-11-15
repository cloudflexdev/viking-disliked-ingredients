chrome.runtime.onInstalled.addListener(() => {
  chrome.action.setBadgeBackgroundColor({ color: '#ff5226' });
  chrome.action.setBadgeTextColor({ color: '#FFFFFF' });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'updateBadgeCount') {
    const count = request.count;
    const tabId = sender.tab.id;

    const badgeText = count > 0 ? count.toString() : '';
    
    chrome.action.setBadgeText({
      text: badgeText,
      tabId: tabId
    });
  }
});