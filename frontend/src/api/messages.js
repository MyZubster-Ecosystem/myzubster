// Messages/Chat API served by the same Vercel application.
const apiUrl = (path) => path;

/**
 * Crea un canale di messaggistica diretta con un altro utente.
 * @param {string} userId - ID dell'altro utente
 * @returns {Promise<{valid:boolean, status:number, channel:Object}>}
 */
export const createDirectChannel = async (userId) => {
  const res = await fetch(apiUrl('/api/chat/channels/direct'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });
  if (!res.ok) throw new Error('Errore creazione canale');
  return res.json();
};

/**
 * Crea un canale di messaggistica per una comunità.
 * @param {string} communityId - ID della comunità
 * @returns {Promise<{valid:boolean, status:number, channel:Object}>}
 */
export const createCommunityChannel = async (communityId) => {
  const res = await fetch(apiUrl('/api/chat/channels/community'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ communityId }),
  });
  if (!res.ok) throw new Error('Errore creazione canale comunità');
  return res.json();
};

/**
 * Invia un messaggio in un canale.
 * @param {string} channelId - ID del canale
 * @param {string} clientMessageId - ID del messaggio generato dal client
 * @param {string} body - Contenuto del messaggio
 * @returns {Promise<{valid:boolean, status:number, message:Object}>}
 */
export const sendMessage = async (channelId, clientMessageId, body) => {
  const res = await fetch(apiUrl(`/api/chat/channels/${channelId}/messages`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientMessageId, body }),
  });
  if (!res.ok) throw new Error('Errore invio messaggio');
  return res.json();
};

/**
 * Elenca i messaggi di un canale.
 * @param {string} channelId - ID del canale
 * @param {Object} [options] - { after, limit }
 * @returns {Promise<{valid:boolean, status:number, messages:Array, cursor:string}>}
 */
export const listMessages = async (channelId, options = {}) => {
  const params = new URLSearchParams();
  if (options.after) params.append('after', options.after);
  if (options.limit) params.append('limit', options.limit);

  const res = await fetch(apiUrl(`/api/chat/channels/${channelId}/messages?${params.toString()}`));
  if (!res.ok) throw new Error('Errore recupero messaggi');
  return res.json();
};

/**
 * Ottiene il conteggio dei messaggi non letti per un canale specifico.
 * @param {string} channelId - ID del canale
 * @returns {Promise<{valid:boolean, status:number, unreadCount:number}>}
 */
export const getChannelUnreadCount = async (channelId) => {
  const res = await fetch(apiUrl(`/api/chat/channels/${channelId}/messages/unread-count`));
  if (!res.ok) throw new Error('Errore recupero conteggio non letti');
  return res.json();
};

/**
 * Ottiene il conteggio totale dei messaggi non letti in tutti i canali.
 * @returns {Promise<{valid:boolean, status:number, unreadCount:number}>}
 */
export const getTotalUnreadCount = async () => {
  const res = await fetch(apiUrl('/api/chat/messages/unread-count'));
  if (!res.ok) throw new Error('Errore recupero conteggio totale non letti');
  return res.json();
};

/**
 * Segna tutti i messaggi di un canale come letti.
 * @param {string} channelId - ID del canale
 * @returns {Promise<{valid:boolean, status:number, markedRead:number}>}
 */
export const markMessagesRead = async (channelId) => {
  const res = await fetch(apiUrl(`/api/chat/channels/${channelId}/messages/read`), {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Errore marcatura messaggi come letti');
  return res.json();
};