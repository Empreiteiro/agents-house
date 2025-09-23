import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, sessionId } = await req.json();
    
    console.log('Langflow chat request:', { message, sessionId });

    const langflowApiKey = Deno.env.get('LANGFLOW_API_KEY');
    const langflowUrl = Deno.env.get('LANGFLOW_URL');
    
    if (!langflowApiKey) {
      console.error('LANGFLOW_API_KEY not found in environment');
      throw new Error('Langflow API key not configured');
    }

    if (!langflowUrl) {
      console.error('LANGFLOW_URL not found in environment');
      throw new Error('Langflow URL not configured');
    }

    console.log('Making streaming request to Langflow API...');
    
    const response = await fetch(`${langflowUrl}${langflowUrl.includes('?') ? '&' : '?'}x-api-key=${langflowApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input_value: message,
        output_type: 'chat',
        input_type: 'chat',
        stream: true,
        tweaks: {
          "ChatInput-wjzWX": {},
          "Prompt-JQhcx": {},
          "ChatOutput-h9a2B": {},
          "AstraVectorStoreComponent-HnCVV": {},
          "ParseData-XuAxI": {},
          "SplitText-5JKJb": {},
          "File-8OoWK": {},
          "OpenAIEmbeddings-3vBPg": {},
          "OpenAI-iWU6b": {}
        },
        session_id: sessionId
      }),
    });

    if (!response.ok) {
      console.error('Langflow API error:', response.status, response.statusText);
      const errorText = await response.text();
      console.error('Error response:', errorText);
      throw new Error(`Langflow API error: ${response.status} ${response.statusText}`);
    }

    // Create a readable stream to handle streaming response
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('No response body stream available');
    }

    // Create a stream for Server-Sent Events
    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();
            
            if (done) {
              controller.enqueue('data: [DONE]\n\n');
              break;
            }
            
            const chunk = decoder.decode(value, { stream: true });
            console.log('Received chunk:', chunk);
            
            // Parse and forward each chunk as SSE
            const lines = chunk.split('\n');
            for (const line of lines) {
              if (line.trim()) {
                try {
                  // Try to parse as JSON to extract the message
                  const data = JSON.parse(line);
                  
                  // Extract the text content from Langflow response
                  let messageText = '';
                  if (data.outputs && data.outputs[0] && data.outputs[0].outputs && data.outputs[0].outputs[0]) {
                    messageText = data.outputs[0].outputs[0].messages?.[0]?.message || 
                                 data.outputs[0].outputs[0].results?.message?.text || '';
                  } else if (data.message) {
                    messageText = data.message;
                  } else if (typeof data === 'string') {
                    messageText = data;
                  }
                  
                  if (messageText) {
                    controller.enqueue(`data: ${JSON.stringify({ text: messageText })}\n\n`);
                  }
                } catch (parseError) {
                  // If not valid JSON, send the raw text
                  if (line.trim()) {
                    controller.enqueue(`data: ${JSON.stringify({ text: line.trim() })}\n\n`);
                  }
                }
              }
            }
          }
        } catch (error) {
          console.error('Error processing stream:', error);
          controller.enqueue(`data: ${JSON.stringify({ error: error.message })}\n\n`);
        } finally {
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Error in langflow-chat function:', error);
    return new Response(JSON.stringify({ 
      error: error.message,
      details: 'Failed to process chat request'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});