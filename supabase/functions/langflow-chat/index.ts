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
    
    console.log('🔧 Langflow chat request:', { message: message?.substring(0, 50) + '...', sessionId });

    const langflowApiKey = Deno.env.get('LANGFLOW_API_KEY');
    const langflowUrl = Deno.env.get('LANGFLOW_URL');
    
    if (!langflowApiKey) {
      console.error('❌ LANGFLOW_API_KEY not found in environment');
      throw new Error('Langflow API key not configured');
    }

    if (!langflowUrl) {
      console.error('❌ LANGFLOW_URL not found in environment');
      throw new Error('Langflow URL not configured');
    }

    console.log('📡 Making request to Langflow API...');
    
    const response = await fetch(`${langflowUrl}${langflowUrl.includes('?') ? '&' : '?'}x-api-key=${langflowApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input_value: message,
        output_type: 'chat',
        input_type: 'chat',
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

    console.log('📥 Response status:', response.status, 'Content-Type:', response.headers.get('content-type'));

    if (!response.ok) {
      console.error('❌ Langflow API error:', response.status, response.statusText);
      const errorText = await response.text();
      console.error('❌ Error response:', errorText);
      throw new Error(`Langflow API error: ${response.status} ${response.statusText}`);
    }

    // Always handle as JSON response since Langflow doesn't do true streaming
    const data = await response.json();
    console.log('📊 Received Langflow response structure:', Object.keys(data));

    // Extract the message text from the Langflow response
    let messageText = '';
    
    if (data.outputs && data.outputs[0] && data.outputs[0].outputs && data.outputs[0].outputs[0]) {
      const output = data.outputs[0].outputs[0];
      console.log('🔍 Output structure:', Object.keys(output));
      
      if (output.results && output.results.message) {
        messageText = output.results.message.text || output.results.message.message || '';
        console.log('✅ Found message in results.message');
      } else if (output.messages && output.messages[0]) {
        messageText = output.messages[0].message || '';
        console.log('✅ Found message in messages[0]');
      }
    }

    if (!messageText && data.message) {
      messageText = data.message;
      console.log('✅ Found message in root.message');
    }

    console.log('📝 Extracted message length:', messageText.length, 'First 100 chars:', messageText.substring(0, 100));

    if (!messageText) {
      console.error('❌ No message text found in response');
      messageText = 'Sorry, I could not process your request. Please try again.';
    }

    // Create streaming simulation with proper timing
    const stream = new ReadableStream({
      start(controller) {
        try {
          console.log('🎬 Starting stream simulation...');
          
          // Split into words for streaming effect
          const words = messageText.split(' ');
          let currentText = '';
          let wordIndex = 0;

          const sendNextChunk = () => {
            if (wordIndex < words.length) {
              currentText += (wordIndex > 0 ? ' ' : '') + words[wordIndex];
              const chunk = `data: ${JSON.stringify({ text: currentText })}\n\n`;
              console.log(`📤 Sending chunk ${wordIndex + 1}/${words.length}`);
              controller.enqueue(chunk);
              wordIndex++;
              
              // Use setTimeout with proper delay
              setTimeout(sendNextChunk, 50);
            } else {
              console.log('✅ Stream completed, sending DONE signal');
              controller.enqueue('data: [DONE]\n\n');
              controller.close();
            }
          };

          sendNextChunk();
        } catch (error) {
          console.error('❌ Error in stream controller:', error);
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
  } catch (error) {
    console.error('❌ Error in langflow-chat function:', error);
    return new Response(JSON.stringify({ 
      error: error.message,
      details: 'Failed to process chat request'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});