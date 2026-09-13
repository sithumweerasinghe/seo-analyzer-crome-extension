// utils/storage.js — Chrome storage wrapper
export const Storage = {
  async get(keys) {
    return chrome.storage.local.get(keys);
  },
  async set(data) {
    return chrome.storage.local.set(data);
  },
  async getSession(keys) {
    return chrome.storage.session.get(keys);
  },
  async setSession(data) {
    return chrome.storage.session.set(data);
  },
  async remove(keys) {
    return chrome.storage.local.remove(keys);
  },
  async getSettings() {
    const { settings = {} } = await chrome.storage.local.get('settings');
    return {
      googleApiKey: '',
      openPageRankKey: '',
      scanOnLoad: false,
      badgeMode: 'score',
      autoHighlight: false,
      exportFormat: 'pdf',
      ...settings
    };
  },
  async saveSettings(settings) {
    return chrome.storage.local.set({ settings });
  }
};
