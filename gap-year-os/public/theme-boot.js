// Apply the saved theme before the page paints, so there is no flash.
try {
  var saved = JSON.parse(localStorage.getItem('gyos-data') || 'null')
  var theme = saved && saved.state && saved.state.settings && saved.state.settings.theme
  if (theme === 'light') document.documentElement.dataset.theme = 'light'
} catch (e) {}
