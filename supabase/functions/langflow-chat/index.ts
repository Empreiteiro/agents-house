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

    console.log('Making request to Langflow API...');
    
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

    // Check if response is actual streaming or complete JSON
    const contentType = response.headers.get('content-type');
    console.log('Response Content-Type:', contentType);

    if (contentType?.includes('application/json')) {
      // Handle complete JSON response (simulate streaming)
      console.log('Handling complete JSON response');
      const data = await response.json();
      console.log('Langflow API complete response received');

      // Extract the message text from the Langflow response
      let messageText = '';
      if (data.outputs && data.outputs[0] && data.outputs[0].outputs && data.outputs[0].outputs[0]) {
        if (data.outputs[0].outputs[0].results && data.outputs[0].outputs[0].results.message) {
          messageText = data.outputs[0].outputs[0].results.message.text || '';
        } else if (data.outputs[0].outputs[0].messages && data.outputs[0].outputs[0].messages[0]) {
          messageText = data.outputs[0].outputs[0].messages[0].message || '';
        }
      }

      if (!messageText && data.message) {
        messageText = data.message;
      }

      console.log('Extracted message text:', messageText.substring(0, 100) + '...');

      // Create streaming simulation
      const stream = new ReadableStream({
        start(controller) {
          try {
            if (!messageText) {
              controller.enqueue(`data: ${JSON.stringify({ error: 'No message text found in response' })}\n\n`);
              controller.enqueue('data: [DONE]\n\n');
              controller.close();
              return;
            }

            // Split into words for streaming effect
            const words = messageText.split(' ');
            let currentText = '';
            let wordIndex = 0;

            const sendNextChunk = () => {
              if (wordIndex < words.length) {
                currentText += (wordIndex > 0 ? ' ' : '') + words[wordIndex];
                controller.enqueue(`data: ${JSON.stringify({ text: currentText })}\n\n`);
                wordIndex++;
                setTimeout(sendNextChunk, 50); // 50ms delay between words
              } else {
                controller.enqueue('data: [DONE]\n\n');
                controller.close();
              }
            };

            sendNextChunk();
          } catch (error) {
            console.error('Error in stream controller:', error);
            controller.enqueue(`data: ${JSON.stringify({ error: error.message })}\n\n`);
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
    } else {
      // Handle actual streaming response  
      console.log('Handling streaming response');
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No response body stream available');
      }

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
              console.log('Received streaming chunk:', chunk.substring(0, 200));
              
              // Process streaming events from Langflow
              const lines = chunk.split('\n');
              for (const line of lines) {
                if (line.trim()) {
                  try {
                    const event = JSON.parse(line);
                    if (event.event === 'token' && event.data?.chunk) {
                      controller.enqueue(`data: ${JSON.stringify({ text: event.data.chunk })}\n\n`);
                    } else if (event.event === 'end' && event.data?.message) {
                      controller.enqueue(`data: ${JSON.stringify({ text: event.data.message })}\n\n`);
                    }
                  } catch (parseError) {
                    console.warn('Failed to parse streaming event:', line);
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
    }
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