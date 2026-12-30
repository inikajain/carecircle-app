import { supabase } from './supabase';

export type ChatMessage = { role: 'user' | 'assistant'; text: string };

export async function askCareCircleAI(messages: ChatMessage[]) {
  if (!supabase) throw new Error('Connect Supabase in .env.local first.');
  const history = messages.slice(-10).map(m => ({ role: m.role, text: m.text }));
  const { data, error } = await supabase.functions.invoke(
    import.meta.env.VITE_CARECIRCLE_AI_FUNCTION || 'carecircle-ai',
    { body: { message: history[history.length - 1]?.text ?? '', history: history.slice(0, -1) } }
  );
  if (error) throw new Error(error.message || 'The care assistant could not respond.');
  const answer = data?.reply ?? data?.response ?? data?.text ?? data?.answer;
  if (!answer || typeof answer !== 'string') throw new Error('The AI function responded, but no reply text was found. Check the function response format.');
  return answer as string;
}