import { useState, useCallback } from 'react';

type SSEParseResult<T> = {
  content: string;
  isDone: boolean;
  parsedData?: T;
};

export function useSSEStream() {
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stream = useCallback(async <T>(
    url: string,
    body: any,
    onChunk: (text: string) => void,
    onDone: (finalJson: T) => void
  ) => {
    setIsStreaming(true);
    setError(null);
    let fullText = "";

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error(`HTTP Error ${response.status}`);
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (dataStr === '[DONE]') continue;
            
            try {
              const data = JSON.parse(dataStr);
              if (data.done) {
                // finished stream chunk specific to done: true pattern
                continue; 
              }
              
              if (data.content) {
                fullText += data.content;
                onChunk(fullText);
              }
            } catch (e) {
              // Not valid JSON yet or partial JSON
            }
          }
        }
      }

      // At the very end, try to parse the entire accumulated string as JSON
      // This supports endpoints that stream a massive JSON object by chunks of its stringified form
      let finalJson: T | null = null;
      try {
        finalJson = JSON.parse(fullText) as T;
      } catch (e) {
        // Fallback: If the chunks themselves weren't partial JSON strings but instead structured SSE objects,
        // then the parsing above might have failed.
        // Assuming fullText is valid JSON for structure analysis
      }

      if (finalJson) {
        onDone(finalJson);
      } else {
        // Just return the raw text if parsing failed
        onDone(fullText as unknown as T);
      }

    } catch (err: any) {
      console.error("Streaming error:", err);
      setError(err.message || "Streaming failed");
    } finally {
      setIsStreaming(false);
    }
  }, []);

  return { stream, isStreaming, error };
}
