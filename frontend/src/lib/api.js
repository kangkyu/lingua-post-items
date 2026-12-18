// API client for database operations
import { API_BASE_URL } from './config.js';

// Helper function to handle API calls
const apiCall = async (endpoint, options = {}) => {
  try {
    const { headers: optionHeaders, ...restOptions } = options;
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...restOptions,
      headers: {
        'Content-Type': 'application/json',
        ...optionHeaders,
      },
    });

    if (response.status === 401) {
      localStorage.removeItem('user');
      localStorage.removeItem('sessionToken');
      window.location.href = '/';
      throw new Error('Session expired. Please sign in again.');
    }

    if (!response.ok) {
      const error = new Error(`API call failed: ${response.status} ${response.statusText}`);
      // What the backend said was wrong, where a form can show it.
      if (response.status < 500) error.reason = (await response.json().catch(() => null))?.error;
      throw error;
    }

    return await response.json();
  } catch (error) {
    console.error('API call error:', error);
    throw error;
  }
};

export const translationService = {
  async getAllTranslations() {
    return await apiCall('/translations');
  },

  async getTranslationById(id) {
    return await apiCall(`/translations/${id}`);
  },

  async createTranslation(translationData, sessionToken) {
    return await apiCall('/translations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify(translationData)
    });
  },

  async updateTranslation(id, translationData, sessionToken) {
    return await apiCall(`/translations/${id}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify(translationData)
    });
  }
};

const authed = (sessionToken) => ({ Authorization: `Bearer ${sessionToken}` });

/** Deletes a whole translation: every version of it, with its nitpicks. */
export const deleteTranslation = (id, sessionToken) =>
  apiCall(`/translations/${id}`, { method: 'DELETE', headers: authed(sessionToken) });

/** Admins only: the sentence and every translation of it. */
export const deleteSentence = (id, sessionToken) =>
  apiCall(`/sentences/${id}`, { method: 'DELETE', headers: authed(sessionToken) });

export const notificationService = {
  list: (sessionToken) => apiCall('/notifications', { headers: authed(sessionToken) }),
  markSeen: (sessionToken) => apiCall('/notifications', { method: 'PUT', headers: authed(sessionToken) }),
};

export const reportService = {
  /** `target` is { translationId } or { commentId }. */
  create: (target, reason, sessionToken) =>
    apiCall('/reports', { method: 'POST', headers: authed(sessionToken), body: JSON.stringify({ ...target, reason }) }),
  list: (sessionToken) => apiCall('/reports', { headers: authed(sessionToken) }),
  dismiss: (id, sessionToken) =>
    apiCall(`/reports/${id}`, { method: 'DELETE', headers: authed(sessionToken) }),
};

export const sentenceService = {
  async getSentences() {
    return await apiCall('/sentences');
  },

  async getSentence(id) {
    return await apiCall(`/sentences/${id}`);
  },

  async createSentence(data, sessionToken) {
    return await apiCall('/sentences', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify(data)
    });
  }
};

export const nitpickService = {
  async getRandom({ language, skip }, sessionToken) {
    const params = new URLSearchParams();
    if (language) params.set('targetLanguage', language);
    if (skip.length > 0) params.set('skip', skip.join(','));
    return await apiCall(`/nitpicks/random?${params}`, {
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      }
    });
  }
};

export const workService = {
  async getWorks(targetLanguage) {
    const query = targetLanguage ? `?targetLanguage=${encodeURIComponent(targetLanguage)}` : '';
    return await apiCall(`/works${query}`);
  },

  async getWork(id, targetLanguage) {
    const query = targetLanguage ? `?targetLanguage=${encodeURIComponent(targetLanguage)}` : '';
    return await apiCall(`/works/${id}${query}`);
  }
};

export const passageService = {
  async getPassage(id) {
    return await apiCall(`/passages/${id}`);
  }
};

export const bookmarkService = {
  async getBookmarks(sessionToken) {
    return await apiCall('/bookmarks', {
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      }
    });
  },

  async createBookmark(data, sessionToken) {
    return await apiCall('/bookmarks', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify(data)
    });
  },

  async deleteBookmark(bookmarkId, sessionToken) {
    return await apiCall(`/bookmarks/${bookmarkId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      }
    });
  },

  async checkTranslationBookmark(translationId, sessionToken) {
    return await apiCall(`/bookmarks/check-translation?translationId=${translationId}`, {
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      }
    });
  }
};

export const commentService = {
  async getByTranslation(translationId) {
    return await apiCall(`/comments/translation/${translationId}`);
  },

  async create(data, sessionToken) {
    return await apiCall('/comments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify(data)
    });
  },

  async delete(commentId, sessionToken) {
    return await apiCall(`/comments/${commentId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      }
    });
  }
};

export const userService = {
  async getUserBookmarks(sessionToken) {
    return await bookmarkService.getBookmarks(sessionToken);
  }
};

export const profileService = {
  async getProfile(sessionToken) {
    return await apiCall('/profile', {
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      }
    });
  },

  async setNickname(nickname, sessionToken) {
    return await apiCall('/profile', {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify({ nickname })
    });
  },

  async getPublicProfile(userId) {
    return await apiCall(`/profile/${userId}`);
  }
};
