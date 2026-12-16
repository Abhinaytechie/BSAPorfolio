export type AIAgentMessage = {
  role: 'user' | 'assistant' | 'tool';
  content: string;
  name?: string;
  tool_call_id?: string;
};

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const AI_UNAVAILABLE_MESSAGE = 'Our AI assistant is temporarily unavailable. Please try again shortly.';

export async function streamAIAgentResponse(
  agent: string,
  history: AIAgentMessage[],
  userInput: string,
  onText: (text: string) => void,
  onReset: () => void,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/ai/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent, history, user_input: userInput }),
    });
  } catch {
    throw new Error(AI_UNAVAILABLE_MESSAGE);
  }
  if (!response.ok || !response.body) {
    throw new Error(AI_UNAVAILABLE_MESSAGE);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  let complete = false;
  try {
    while (!complete) {
      const { value, done } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const frames = pending.split(/\r?\n\r?\n/);
      pending = frames.pop() || '';
      for (const frame of frames) {
        let event = 'message';
        const data: string[] = [];
        for (const line of frame.split(/\r?\n/)) {
          if (line.startsWith('event:')) event = line.slice(6).trim();
          if (line.startsWith('data:')) data.push(line.slice(5).trim());
        }
        if (!data.length) continue;
        let payload: { text?: string; message?: string };
        try {
          payload = JSON.parse(data.join('\n')) as { text?: string; message?: string };
        } catch {
          throw new Error(AI_UNAVAILABLE_MESSAGE);
        }
        if (event === 'delta' && payload.text) onText(payload.text);
        if (event === 'reset') onReset();
        if (event === 'error') throw new Error(AI_UNAVAILABLE_MESSAGE);
        if (event === 'complete') complete = true;
      }
      if (done) break;
    }
  } catch {
    throw new Error(AI_UNAVAILABLE_MESSAGE);
  } finally {
    reader.releaseLock();
  }
}
