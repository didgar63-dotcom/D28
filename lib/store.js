import { Redis } from "@upstash/redis";

let redis = null;
export function getStore() {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    if (!redis) redis = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN });
    return {
      async pushJSONL(key, obj) { return redis.rpush(key, JSON.stringify(obj)); },
      async getAll(key, limit=100) { return (await redis.lrange(key, -limit, -1)).map(x=>JSON.parse(x)); }
    };
  }
  return {
    async pushJSONL(key, obj){ return null; },
    async getAll(key){ return []; }
  };
}
