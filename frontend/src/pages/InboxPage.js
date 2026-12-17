import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getTotalUnreadCount,
  listMessages,
  createDirectChannel
} from '../api/messages';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

function InboxPage() {
  const navigate = useNavigate();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchUnreadCount();
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const result = await getTotalUnreadCount();
      if (result.valid) {
        setUnreadCount(result.unreadCount);
      }
    } catch (err) {
      console.error('Failed to fetch unread count:', err);
    }
  };

  const fetchChannels = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/chat/channels`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (!res.ok) throw new Error('Failed to fetch channels');
      const data = await res.json();
      setChannels(data.channels || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (channelId) => {
    try {
      const result = await listMessages(channelId);
      if (result.valid) {
        setMessages(result.messages || []);
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    }
  };

  const handleChannelSelect = (channel) => {
    setSelectedChannel(channel);
    fetchMessages(channel.channelId);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChannel) return;

    try {
      setSending(true);
      const clientMessageId = `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const result = await fetch(`${API_URL}/api/chat/channels/${selectedChannel.channelId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          clientMessageId,
          body: newMessage
        })
      });
      
      if (result.ok) {
        setNewMessage('');
        fetchMessages(selectedChannel.channelId);
        fetchUnreadCount();
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  const handleStartConversation = async () => {
    const userId = prompt('Inserisci ID utente per iniziare una conversazione:');
    if (!userId) return;

    try {
      const result = await createDirectChannel(userId);
      if (result.valid && result.channel) {
        fetchChannels();
        handleChannelSelect(result.channel);
      }
    } catch (err) {
      console.error('Failed to create channel:', err);
    }
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Caricamento messaggi...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>📬 Inbox</h1>
        <button onClick={handleStartConversation} style={styles.newChatBtn}>
          + Nuova Conversazione
        </button>
      </div>

      {unreadCount > 0 && (
        <div style={styles.unreadBadge}>
          {unreadCount} messaggio{unreadCount !== 1 ? 'i' : ''} non letto{unreadCount !== 1 ? 'i' : ''}
        </div>
      )}

      {error && (
        <div style={styles.error}>{error}</div>
      )}

      <div style={styles.main}>
        <div style={styles.channelList}>
          {channels.length === 0 ? (
            <div style={styles.emptyState}>
              Nessuna conversazione. Inizia una nuova chat!
            </div>
          ) : (
            channels.map(channel => (
              <div
                key={channel.channelId}
                onClick={() => handleChannelSelect(channel)}
                style={{
                  ...styles.channelItem,
                  ...(selectedChannel?.channelId === channel.channelId ? styles.channelItemSelected : {})
                }}
              >
                <div style={styles.channelAvatar}>
                  {channel.type === 'community' ? '🏘️' : '👤'}
                </div>
                <div style={styles.channelInfo}>
                  <div style={styles.channelName}>
                    {channel.type === 'community' 
                      ? `Comunità: ${channel.communityId}` 
                      : `Chat diretta`}
                  </div>
                  <div style={styles.channelPreview}>
                    {channel.lastMessage?.body?.substring(0, 50) || 'Nessun messaggio'}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div style={styles.messageArea}>
          {selectedChannel ? (
            <>
              <div style={styles.messageHeader}>
                <h2 style={styles.messageTitle}>
                  {selectedChannel.type === 'community' 
                    ? `Comunità: ${selectedChannel.communityId}` 
                    : 'Chat diretta'}
                </h2>
              </div>
              
              <div style={styles.messages}>
                {messages.length === 0 ? (
                  <div style={styles.noMessages}>Nessun messaggio in questa conversazione</div>
                ) : (
                  messages.map((msg, idx) => (
                    <div
                      key={msg.messageId || idx}
                      style={{
                        ...styles.message,
                        ...(msg.senderUserId === localStorage.getItem('userId') ? styles.messageOwn : {})
                      }}
                    >
                      <div style={styles.messageContent}>{msg.body}</div>
                      <div style={styles.messageTime}>{formatTime(msg.createdAt)}</div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSendMessage} style={styles.inputArea}>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Scrivi un messaggio..."
                  style={styles.input}
                  disabled={sending}
                />
                <button type="submit" style={styles.sendBtn} disabled={sending || !newMessage.trim()}>
                  {sending ? '...' : 'Invia'}
                </button>
              </form>
            </>
          ) : (
            <div style={styles.noChannelSelected}>
              Seleziona una conversazione per visualizzare i messaggi
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: '#0f172a',
    color: '#e2e8f0',
    padding: '20px',
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  title: {
    fontSize: '28px',
    fontWeight: '700',
    margin: 0,
    background: 'linear-gradient(135deg, #10b981, #3b82f6)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  newChatBtn: {
    background: '#1e293b',
    color: '#e2e8f0',
    border: '1px solid #334155',
    padding: '10px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'background 0.2s',
  },
  unreadBadge: {
    background: '#dc2626',
    color: 'white',
    padding: '8px 16px',
    borderRadius: '8px',
    marginBottom: '20px',
    fontSize: '14px',
    fontWeight: '500',
    display: 'inline-block',
  },
  error: {
    background: '#7f1d1d',
    color: '#fca5a5',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '20px',
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
    color: '#64748b',
  },
  main: {
    display: 'grid',
    gridTemplateColumns: '280px 1fr',
    gap: '20px',
    height: 'calc(100vh - 160px)',
  },
  channelList: {
    background: '#1e293b',
    borderRadius: '12px',
    border: '1px solid #334155',
    overflow: 'auto',
  },
  channelItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 16px',
    cursor: 'pointer',
    borderBottom: '1px solid #334155',
    transition: 'background 0.2s',
  },
  channelItemSelected: {
    background: '#334155',
  },
  channelAvatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: '#334155',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '20px',
    marginRight: '12px',
  },
  channelInfo: {
    flex: 1,
    overflow: 'hidden',
  },
  channelName: {
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '4px',
  },
  channelPreview: {
    fontSize: '12px',
    color: '#94a3b8',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  emptyState: {
    padding: '40px 20px',
    textAlign: 'center',
    color: '#64748b',
  },
  messageArea: {
    background: '#1e293b',
    borderRadius: '12px',
    border: '1px solid #334155',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  messageHeader: {
    padding: '16px 20px',
    borderBottom: '1px solid #334155',
  },
  messageTitle: {
    margin: 0,
    fontSize: '18px',
    fontWeight: '600',
  },
  messages: {
    flex: 1,
    overflow: 'auto',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  message: {
    background: '#334155',
    padding: '12px 16px',
    borderRadius: '12px',
    maxWidth: '70%',
    alignSelf: 'flex-start',
  },
  messageOwn: {
    background: '#1d4ed8',
    alignSelf: 'flex-end',
  },
  messageContent: {
    fontSize: '14px',
    lineHeight: '1.5',
    marginBottom: '4px',
  },
  messageTime: {
    fontSize: '11px',
    color: '#94a3b8',
    textAlign: 'right',
  },
  noMessages: {
    textAlign: 'center',
    color: '#64748b',
    padding: '40px',
  },
  noChannelSelected: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: '#64748b',
  },
  inputArea: {
    display: 'flex',
    gap: '12px',
    padding: '16px 20px',
    borderTop: '1px solid #334155',
  },
  input: {
    flex: 1,
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '12px 16px',
    color: '#e2e8f0',
    fontSize: '14px',
    outline: 'none',
  },
  sendBtn: {
    background: '#1d4ed8',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 24px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
  },
};

export default InboxPage;