import FirebaseService from '../databases/firebase.database.js';
import RedisService from '../databases/redis.database.js';

import { MemoryCache } from '../utils/cache.js';
import { DatabaseError } from '../utils/error.js';

export interface SaveOptions {
  /**
   * When true, updates the in-memory hot cache immediately and persists
   * to Firestore + Redis in the background for low-latency real-time gameplay.
   */
  background?: boolean;
}

class DatabaseController {
  private static instance: DatabaseController = new DatabaseController();
  private redis: RedisService;
  private firebase: FirebaseService;
  private hotCache: MemoryCache;

  private constructor() {
    this.redis = new RedisService();
    this.firebase = new FirebaseService();
    this.hotCache = new MemoryCache(500, 10 * 60 * 1000);

    this.redis.connect();
  }

  static getInstance(): DatabaseController {
    return this.instance;
  }

  loadData = async <T extends object>(prefix: string, id: string): Promise<T | null> => {
    const cacheKey = `${prefix}:${id}`;

    // 1. In-memory hot cache (<0.1ms)
    const hotData = this.hotCache.get<T>(cacheKey);
    if (hotData) {
      return hotData;
    }

    // 2. Remote Redis cache (skip network call if disabled)
    if (this.redis.isEnabled) {
      try {
        const cachedData = await this.redis.getItem<T>(cacheKey);
        if (cachedData) {
          this.hotCache.set(cacheKey, cachedData);
          return cachedData;
        }
      } catch (err) {
        console.warn(`Redis read failed for ${cacheKey}. Falling back directly to Firestore:`, err);
      }
    }

    // 3. Durable Firestore store
    try {
      const data = await this.firebase.getDoc<T>(prefix, id);
      if (!data) {
        return null;
      }

      this.hotCache.set(cacheKey, data);

      if (this.redis.isEnabled) {
        void this.redis.setItem<T>(cacheKey, data).catch(err => {
          console.warn(`Redis cache update failed for ${cacheKey}:`, err);
        });
      }

      return data;
    } catch (err) {
      console.error(`Database load operation failed for Firestore at ${prefix}/${id}:`, err);
      throw new DatabaseError();
    }
  };

  saveData = async <T extends object>(prefix: string, data: T, id: string, options?: SaveOptions) => {
    const cacheKey = `${prefix}:${id}`;
    this.hotCache.set(cacheKey, data);

    const writeRedis = () => {
      if (!this.redis.isEnabled) return Promise.resolve(null);
      return this.redis.setItem<T>(cacheKey, data).catch(err => {
        console.warn(`Redis cache update failed for ${cacheKey}:`, err);
        return null;
      });
    };

    if (options?.background) {
      void this.firebase.setDoc<T>(prefix, id, data).catch(err => {
        console.error(`Background Firestore save failed for ${prefix}/${id}:`, err);
      });
      void writeRedis();
      return;
    }

    // Durable path: persist to Firestore and Redis concurrently instead of sequentially.
    const [firestoreResult] = await Promise.allSettled([this.firebase.setDoc<T>(prefix, id, data), writeRedis()]);

    if (firestoreResult.status === 'rejected') {
      console.error(`Database save operation failed for Firestore at ${prefix}/${id}:`, firestoreResult.reason);
      throw new DatabaseError();
    }
  };

  deleteData = async (prefix: string, id: string) => {
    const cacheKey = `${prefix}:${id}`;
    this.hotCache.delete(cacheKey);

    const removeRedis = () => {
      if (!this.redis.isEnabled) return Promise.resolve(null);
      return this.redis.removeItem(cacheKey).catch(err => {
        console.warn(`Redis cache evict failed for ${cacheKey}:`, err);
        return null;
      });
    };

    const [firestoreResult] = await Promise.allSettled([this.firebase.removeDoc(prefix, id), removeRedis()]);

    if (firestoreResult.status === 'rejected') {
      console.error(`Database delete operation failed for Firestore at ${prefix}/${id}:`, firestoreResult.reason);
      throw new DatabaseError();
    }
  };
}

export default DatabaseController.getInstance();
