import { supabase } from './supabaseClient';

export type SyncTopic =
  | 'team'
  | 'leadership'
  | 'requests'
  | 'events'
  | 'workshops'
  | 'album'
  | 'settings'
  | 'announcements'
  | 'registrations'
  | 'all';

const SYNC_EVENT_NAME = 'ndsc:data-sync';

export function publishSyncTopic(topic: SyncTopic) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ topic: SyncTopic }>(SYNC_EVENT_NAME, {
      detail: { topic },
    })
  );
}

export function subscribeSyncTopics(
  topics: SyncTopic[],
  onSync: () => void,
  supabaseTables: string[] = []
): () => void {
  if (typeof window === 'undefined') return () => {};

  const topicSet = new Set<SyncTopic>(topics);

  const handleCustomSync = (event: Event) => {
    const custom = event as CustomEvent<{ topic?: SyncTopic }>;
    const t = custom.detail?.topic;
    if (!t || t === 'all' || topicSet.has(t) || topicSet.has('all')) {
      onSync();
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith('ndsc_')) {
      onSync();
    }
  };

  window.addEventListener(SYNC_EVENT_NAME, handleCustomSync);
  window.addEventListener('storage', handleStorage);

  // Subscribe to Supabase Realtime when live backend is connected
  const channel =
    supabase && supabaseTables.length > 0
      ? supabase.channel(`ndsc-sync-${topics.join('-')}-${Date.now()}`)
      : null;

  if (channel) {
    for (const table of supabaseTables) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => onSync()
      );
    }
    channel.subscribe();
  }

  return () => {
    window.removeEventListener(SYNC_EVENT_NAME, handleCustomSync);
    window.removeEventListener('storage', handleStorage);
    if (channel && supabase) {
      void supabase.removeChannel(channel);
    }
  };
}
