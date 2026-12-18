import API from './api';

const LOCAL_MSG_PREFIX = 'scoreavenue_chat_msgs_';
const MAX_LOCAL_MSGS = 300;

const readLocalMessages = (conversationId) => {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_MSG_PREFIX}${conversationId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLocalMessages = (conversationId, messages) => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const trimmed = Array.isArray(messages) ? messages.slice(-MAX_LOCAL_MSGS) : [];
    window.localStorage.setItem(`${LOCAL_MSG_PREFIX}${conversationId}`, JSON.stringify(trimmed));
  } catch {
    // Ignore quota errors
  }
};

const mergeMessagesList = (existing, incoming) => {
  const byKey = new Map();
  for (const m of existing || []) {
    byKey.set(String(m.uuid || m.id), m);
  }
  for (const m of incoming || []) {
    byKey.set(String(m.uuid || m.id), m);
  }
  return Array.from(byKey.values()).sort(
    (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
  );
};

const chatService = {
  getConversations: async () => {
    try {
      const res = await API.get('/chat/conversations');
      return res.data?.data?.items || [];
    } catch (err) {
      console.warn('Failed to load conversations:', err?.message);
      return [];
    }
  },

  getTotalUnread: async () => {
    try {
      const res = await API.get('/chat/unread-count');
      return res.data?.data?.totalUnread || 0;
    } catch (err) {
      console.warn('Failed to load unread count:', err?.message);
      return 0;
    }
  },

  getConversationDetails: async (id) => {
    const res = await API.get(`/chat/conversations/${id}`);
    return res.data?.data;
  },

  getLocalMessages: (id) => readLocalMessages(id),

  saveLocalMessage: (id, msg) => {
    if (!id || !msg) return [];
    const merged = mergeMessagesList(readLocalMessages(id), [msg]);
    writeLocalMessages(id, merged);
    return merged;
  },

  updateLocalMessage: (id, messageId, patch) => {
    if (!id || !messageId) return;
    const key = String(messageId);
    const updated = readLocalMessages(id).map((m) =>
      String(m.uuid || m.id) === key || String(m.id) === key ? { ...m, ...patch } : m
    );
    writeLocalMessages(id, updated);
  },

  deleteLocalMessage: (id, messageId) => {
    if (!id || !messageId) return;
    const key = String(messageId);
    const updated = readLocalMessages(id).map((m) =>
      String(m.uuid || m.id) === key || String(m.id) === key
        ? { ...m, isDeleted: true, content: 'This message was deleted' }
        : m
    );
    writeLocalMessages(id, updated);
  },

  acknowledgeMessages: async (id, messageIds = null) => {
    if (!id) return;
    await API.post(`/chat/conversations/${id}/ack`, { messageIds });
  },

  getMessages: async (id, { cursor = null, limit = 100 } = {}) => {
    const localMsgs = readLocalMessages(id);
    try {
      const params = {};
      if (cursor) params.cursor = cursor;
      if (limit) params.limit = limit;
      const res = await API.get(`/chat/conversations/${id}/messages`, { params });
      const pending = res.data?.data?.items || [];
      if (pending.length > 0) {
        const merged = mergeMessagesList(localMsgs, pending);
        writeLocalMessages(id, merged);
        const ids = pending.map((m) => m.uuid || m.id).filter(Boolean);
        API.post(`/chat/conversations/${id}/ack`, { messageIds: ids }).catch(() => {});
        return { items: merged, nextCursor: null };
      }
    } catch (err) {
      console.warn('Failed to fetch pending chat messages, using local cache:', err?.message);
    }
    return { items: localMsgs, nextCursor: null };
  },

  sendMessage: async (id, payload) => {
    let sentMsg;
    if (payload instanceof FormData) {
      const res = await API.post(`/chat/conversations/${id}/messages`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      sentMsg = res.data?.data;
    } else {
      const res = await API.post(`/chat/conversations/${id}/messages`, payload);
      sentMsg = res.data?.data;
    }
    if (sentMsg) {
      chatService.saveLocalMessage(id, sentMsg);
    }
    return sentMsg;
  },

  markAsRead: async (id, messageId = null) => {
    const res = await API.post(`/chat/conversations/${id}/read`, { messageId });
    return res.data;
  },

  getOrCreateDirectChat: async (targetUserId) => {
    const id = typeof targetUserId === 'object' && targetUserId !== null
      ? Number(targetUserId.id || targetUserId.userId || targetUserId.targetUserId)
      : Number(targetUserId);
    const res = await API.post('/chat/direct', { targetUserId: id });
    return res.data?.data;
  },

  getTeamChat: async (teamId) => {
    const res = await API.get(`/chat/team/${teamId}`);
    return res.data?.data;
  },

  getTournamentChat: async (tournamentId) => {
    const res = await API.get(`/chat/tournament/${tournamentId}`);
    return res.data?.data;
  },

  updateGroupSettings: async (id, data) => {
    const res = await API.patch(`/chat/conversations/${id}/settings`, data);
    return res.data?.data;
  },

  addMember: async (id, targetUserId) => {
    const res = await API.post(`/chat/conversations/${id}/members`, { targetUserId });
    return res.data;
  },

  removeMember: async (id, targetUserId) => {
    const res = await API.delete(`/chat/conversations/${id}/members/${targetUserId}`);
    return res.data;
  },

  updateMemberRole: async (id, targetUserId, role) => {
    const res = await API.patch(`/chat/conversations/${id}/members/${targetUserId}/role`, { role });
    return res.data;
  },

  deleteMessage: async (messageId, conversationId = null) => {
    const res = await API.delete(`/chat/messages/${messageId}`, {
      data: conversationId ? { conversationId } : undefined
    });
    if (conversationId) {
      chatService.deleteLocalMessage(conversationId, messageId);
    }
    return res.data;
  },

  editMessage: async (messageId, content, conversationId = null) => {
    const res = await API.patch(`/chat/messages/${messageId}`, {
      content,
      ...(conversationId ? { conversationId } : {})
    });
    if (conversationId) {
      chatService.updateLocalMessage(conversationId, messageId, { content, isEdited: true });
    }
    return res.data;
  },

  searchUsers: async (query) => {
    const res = await API.get('/chat/users/search', { params: { q: query } });
    return res.data?.data?.items || [];
  }
};

export default chatService;

