// Application Environment and Integration Configuration

export const ENV = {
  SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://xkjnpzsujwljqdoboavw.supabase.co',
  SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_DTrcRpc8GhP0Nb2rlK4CvA_MLYU_aeD',

  AI_PROVIDER: process.env.EXPO_PUBLIC_AI_PROVIDER === 'local_fallback' ? 'local_fallback' : 'supabase_edge',
  // Open-Meteo API (Free public tier, no secret API key required)
  OPEN_METEO_BASE_URL: 'https://api.open-meteo.com/v1/forecast',
};
